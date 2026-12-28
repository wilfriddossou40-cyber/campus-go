import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import { publicNavigationLinks } from '@/components/navigation/publicNavigation.js'
import Link from '@/routes/Link.jsx'

const desktopLinkClasses =
  'rounded-sm border-b border-transparent py-2 text-sm font-semibold tracking-[0.01em] text-slate-300 transition-colors hover:border-campus-teal-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500 motion-reduce:transition-none'

function PublicNavLinks({ onNavigate }) {
  return publicNavigationLinks.map((link) => (
    <a
      key={link.href}
      href={link.href}
      onClick={onNavigate}
      className={desktopLinkClasses}
    >
      {link.label}
    </a>
  ))
}

export default function PublicNavbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const shouldReduceMotion = useReducedMotion()
  const closeMenu = () => setIsMenuOpen(false)

  return (
    <header
      id="accueil"
      className="relative z-20 bg-campus-navy-950 text-white"
    >
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
        <CampusGoBrand />

        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-9 md:flex lg:gap-11"
        >
          <PublicNavLinks />
        </nav>

        <div className="hidden items-center gap-8 md:flex">
          <Link
            to="/connexion"
            className="rounded-sm py-2 text-sm font-semibold text-white transition-colors hover:text-campus-teal-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500 motion-reduce:transition-none"
          >
            Connexion
          </Link>
          <Link
            to="/inscription"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-semibold text-campus-navy-950 transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-campus-teal-300 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transform-none motion-reduce:transition-none"
          >
            Rejoindre le campus
          </Link>
        </div>

        <button
          type="button"
          aria-label={isMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={isMenuOpen}
          aria-controls={isMenuOpen ? 'public-mobile-navigation' : undefined}
          onClick={() => setIsMenuOpen((open) => !open)}
          className="grid size-11 place-items-center rounded-lg text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-500 md:hidden motion-reduce:transition-none"
        >
          {isMenuOpen ? (
            <X aria-hidden="true" size={22} />
          ) : (
            <Menu aria-hidden="true" size={22} />
          )}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {isMenuOpen && (
          <motion.div
            id="public-mobile-navigation"
            key="public-mobile-navigation"
            initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: 'easeOut' }}
            className="overflow-hidden border-t border-white/10 px-5 pb-6 pt-3 md:hidden"
          >
            <nav aria-label="Navigation mobile" className="flex flex-col">
              <PublicNavLinks onNavigate={closeMenu} />
            </nav>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link
                to="/connexion"
                onClick={closeMenu}
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/30 px-4 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-500"
              >
                Connexion
              </Link>
              <Link
                to="/inscription"
                onClick={closeMenu}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-campus-teal-500 px-4 text-sm font-semibold text-campus-navy-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                S’inscrire
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
