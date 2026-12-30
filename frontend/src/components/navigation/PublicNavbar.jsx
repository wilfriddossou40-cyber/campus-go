import { useEffect, useState } from 'react'
import { LogOut, Menu, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import { publicNavigationLinks } from '@/components/navigation/publicNavigation.js'
import { api } from '@/lib/api.js'
import { feedbackMessages, notifyAfterNavigation, notifyError } from '@/lib/feedback.js'

const linkClass =
  'border-b-2 border-transparent py-2 text-[15px] font-semibold text-campus-sand-200 transition-colors hover:border-campus-brand-500 hover:text-white'

export default function PublicNavbar() {
  const [user, setUser] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const reduceMotion = useReducedMotion()
  const accountHref = user?.role === 'Organisateur' ? '/organisateur' : '/reservations'
  const accountLabel = user?.role === 'Organisateur' ? 'Espace organisateur' : 'Espace étudiant'
  const displayName = user ? `${user.prenom} ${user.nom}`.trim() : ''
  const initials = user ? `${user.prenom?.[0] ?? ''}${user.nom?.[0] ?? ''}`.toUpperCase() : ''

  useEffect(() => {
    api.get('/auth/moi').then(setUser).catch(() => setUser(null))
  }, [])

  async function logout() {
    try {
      await api.post('/auth/deconnexion')
      notifyAfterNavigation('success', feedbackMessages.logoutSuccess)
      window.location.assign('/')
    } catch (error) {
      notifyError(error)
    }
  }

  return (
    <header id="accueil" className="relative z-20 border-b border-white/10 bg-campus-ink-950 text-white">
      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <CampusGoBrand />
        <nav aria-label="Navigation principale" className="hidden items-center gap-7 lg:flex xl:gap-9">
          {publicNavigationLinks.map((item) => (
            <a key={item.href} href={item.href} className={linkClass}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-4 lg:flex xl:gap-6">
          {user ? (
            <>
              <a
                href={accountHref}
                aria-label={accountLabel}
                className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-white/15 bg-white/5 py-1 pl-1.5 pr-3.5 text-white transition hover:border-campus-brand-400 hover:bg-white/10"
              >
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-campus-brand-500 text-xs font-bold text-campus-ink-950"
                >
                  {initials}
                </span>
                <span className="flex flex-col items-start leading-tight">
                  <span className="max-w-32 truncate text-sm font-semibold">{displayName}</span>
                  <span className="text-xs text-campus-sand-300">{accountLabel}</span>
                </span>
              </a>
              <button
                type="button"
                onClick={logout}
                aria-label="Déconnexion"
                className="grid size-11 place-items-center rounded-full text-campus-sand-200 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut aria-hidden="true" size={18} />
              </button>
            </>
          ) : (
            <>
              <a href="/connexion" className={linkClass}>
                Connexion
              </a>
              <a href="/inscription" className="cg-btn cg-btn-primary cg-btn-sm">
                Créer un compte
              </a>
            </>
          )}
        </div>
        <button
          type="button"
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={menuOpen}
          aria-controls="public-mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-11 place-items-center rounded-xl text-white transition-colors hover:bg-white/10 lg:hidden"
        >
          {menuOpen ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
        </button>
      </div>
      <AnimatePresence initial={false}>
        {menuOpen && (
          <motion.div
            id="public-mobile-navigation"
            initial={reduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
            className="border-t border-white/10 px-5 pb-5 pt-2 sm:px-8 lg:hidden"
          >
            <nav aria-label="Navigation mobile" className="flex flex-col">
              {publicNavigationLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-11 items-center border-b border-white/10 text-base font-semibold text-campus-sand-100"
                >
                  {item.label}
                </a>
              ))}
              {user && (
                <>
                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
                    <span
                      aria-hidden="true"
                      className="grid size-10 shrink-0 place-items-center rounded-full bg-campus-brand-500 text-sm font-bold text-campus-ink-950"
                    >
                      {initials}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{displayName}</span>
                      <span className="mt-0.5 block text-xs text-campus-sand-300">{accountLabel}</span>
                    </span>
                  </div>
                  <a
                    href={accountHref}
                    onClick={() => setMenuOpen(false)}
                    className="cg-btn cg-btn-outline-light mt-3 w-full"
                  >
                    Ouvrir mon espace
                  </a>
                  <button type="button" onClick={logout} className="cg-btn cg-btn-outline-light mt-3 w-full">
                    <LogOut aria-hidden="true" size={16} /> Déconnexion
                  </button>
                </>
              )}
            </nav>
            {!user && (
              <div className="mt-4 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                <a
                  href="/connexion"
                  onClick={() => setMenuOpen(false)}
                  className="cg-btn cg-btn-outline-light"
                >
                  Connexion
                </a>
                <a
                  href="/inscription"
                  onClick={() => setMenuOpen(false)}
                  className="cg-btn cg-btn-primary"
                >
                  Créer un compte
                </a>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
