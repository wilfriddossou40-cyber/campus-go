import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import { publicNavigationLinks } from '@/components/navigation/publicNavigation.js'
import Link from '@/routes/Link.jsx'

export default function PublicFooter() {
  return (
    <footer className="border-t border-white/10 bg-campus-navy-950 text-white">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16 lg:px-12">
        <div className="flex flex-col justify-between gap-9 border-b border-white/15 pb-10 md:flex-row md:items-start">
          <div className="max-w-md">
            <CampusGoBrand />
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-300">
              La plateforme des sorties académiques, visites de terrain et
              découvertes professionnelles de l’ISGG.
            </p>
          </div>

          <nav
            aria-label="Navigation de pied de page"
            className="grid grid-cols-2 gap-x-10 gap-y-4 text-sm font-medium sm:flex sm:flex-wrap sm:gap-x-9"
          >
            {publicNavigationLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="w-fit rounded-sm text-slate-300 transition-[color,transform] hover:translate-x-0.5 hover:text-campus-teal-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500 motion-reduce:transform-none motion-reduce:transition-none"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/connexion"
              className="w-fit rounded-sm text-slate-300 transition-[color,transform] hover:translate-x-0.5 hover:text-campus-teal-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500 motion-reduce:transform-none motion-reduce:transition-none"
            >
              Connexion
            </Link>
          </nav>
        </div>

        <div className="flex flex-col gap-2 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CAMPUS GO · ISGG Bénin</p>
          <p>Institut Supérieur de Génie Civil et de Gestion</p>
        </div>
      </div>
    </footer>
  )
}
