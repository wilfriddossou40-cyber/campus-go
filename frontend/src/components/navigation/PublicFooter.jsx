import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import { publicNavigationLinks } from '@/components/navigation/publicNavigation.js'
import logoIsgg from '@/assets/logo-isgg.png'

export default function PublicFooter() {
  return (
    <footer className="border-t border-white/10 bg-campus-ink-950 text-white">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16 lg:px-12">
        <div className="flex flex-col justify-between gap-10 border-b border-white/10 pb-10 md:flex-row md:items-start">
          <div className="max-w-md">
            <div className="inline-flex rounded-2xl bg-white p-3">
              <img
                src={logoIsgg}
                alt="Logo officiel de l’ISGG — Institut Supérieur de Génie Civil et de Gestion"
                className="h-20 w-auto"
              />
            </div>
            <div className="mt-5">
              <CampusGoBrand />
            </div>
            <p className="mt-4 max-w-sm text-[15px] leading-7 text-campus-sand-200">
              La plateforme des sorties académiques, visites de terrain et
              découvertes professionnelles de l’ISGG.
            </p>
          </div>

          <nav
            aria-label="Navigation de pied de page"
            className="grid grid-cols-2 gap-x-10 gap-y-3 text-[15px] font-semibold sm:flex sm:flex-wrap sm:gap-x-9"
          >
            {publicNavigationLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="w-fit rounded-sm py-1 text-campus-sand-200 transition-colors hover:text-campus-brand-400"
              >
                {link.label}
              </a>
            ))}
            <a
              href="/connexion"
              className="w-fit rounded-sm py-1 text-campus-sand-200 transition-colors hover:text-campus-brand-400"
            >
              Connexion
            </a>
          </nav>
        </div>

        <div className="flex flex-col gap-2 pt-5 text-[13px] text-campus-sand-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CAMPUS GO · ISGG Bénin</p>
          <p>Institut Supérieur de Génie Civil et de Gestion</p>
        </div>
      </div>
    </footer>
  )
}
