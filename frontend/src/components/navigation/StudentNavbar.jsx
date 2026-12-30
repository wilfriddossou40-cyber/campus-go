import { useEffect, useState } from 'react'
import { LogOut, Menu, X } from 'lucide-react'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import { api } from '@/lib/api.js'
import { feedbackMessages, notifyAfterNavigation, notifyError } from '@/lib/feedback.js'

const studentLinks = [
  { label: 'Découvrir les sorties', href: '/sorties' },
  { label: 'Mes réservations', href: '/reservations' },
  { label: 'Mes tickets', href: '/tickets' },
  { label: 'Mes paiements', href: '/paiements' },
]

export default function StudentNavbar() {
  const [user, setUser] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const currentPath = window.location.pathname
  const initials = user ? ((user.prenom?.[0] ?? '') + (user.nom?.[0] ?? '')).toUpperCase() : ''
  const displayName = user ? (user.prenom + ' ' + user.nom).trim() : ''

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

  function isActive(href) {
    return href === currentPath || (href === '/sorties' && currentPath.startsWith('/sorties/'))
  }

  function linkClass(href) {
    const active = isActive(href)
    return `border-b-2 py-2 text-[15px] font-semibold transition-colors ${
      active
        ? 'border-campus-brand-500 text-campus-brand-400'
        : 'border-transparent text-campus-sand-200 hover:text-white'
    }`
  }

  return (
    <header className="relative z-20 border-b border-white/10 bg-campus-ink-950 text-white">
      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <CampusGoBrand />

        <nav aria-label="Navigation étudiant" className="hidden items-center gap-6 lg:flex xl:gap-8">
          {studentLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={linkClass(link.href)}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <>
              <div className="inline-flex min-h-11 max-w-56 items-center gap-2.5 rounded-full border border-white/15 bg-white/5 py-1 pl-1.5 pr-4">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-campus-brand-500 text-sm font-bold text-campus-ink-950"
                >
                  {initials}
                </span>
                <span className="truncate text-sm font-semibold">{displayName}</span>
              </div>
              <span aria-hidden="true" className="mx-1 h-6 w-px bg-white/15" />
              <button
                onClick={logout}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-campus-sand-200 transition hover:bg-white/5 hover:text-white"
                type="button"
              >
                <LogOut aria-hidden="true" size={16} />
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <a
                href="/connexion"
                className="rounded-full px-3 py-2 text-[15px] font-semibold text-campus-sand-200 transition hover:text-white"
              >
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
          aria-expanded={menuOpen}
          aria-controls="student-mobile-navigation"
          aria-label={menuOpen ? 'Fermer le menu étudiant' : 'Ouvrir le menu étudiant'}
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-11 place-items-center rounded-xl border border-white/10 text-white transition hover:bg-white/10 lg:hidden"
        >
          {menuOpen ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="student-mobile-navigation"
          aria-label="Navigation étudiant mobile"
          className="border-t border-white/10 px-5 pb-5 pt-3 sm:px-8 lg:hidden"
        >
          {user && (
            <div className="mb-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-campus-brand-500 text-sm font-bold text-campus-ink-950"
              >
                {initials}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wider text-campus-sand-300">
                  Espace étudiant
                </span>
                <span className="mt-0.5 block truncate text-sm font-semibold">{displayName}</span>
              </span>
            </div>
          )}
          <div className="flex flex-col">
            {studentLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center border-b border-white/10 text-base font-semibold text-campus-sand-100"
              >
                {link.label}
              </a>
            ))}
          </div>
          {user ? (
            <button onClick={logout} className="cg-btn cg-btn-outline-light mt-4 w-full" type="button">
              <LogOut aria-hidden="true" size={16} />
              Déconnexion
            </button>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
              <a href="/connexion" onClick={() => setMenuOpen(false)} className="cg-btn cg-btn-outline-light">
                Connexion
              </a>
              <a href="/inscription" onClick={() => setMenuOpen(false)} className="cg-btn cg-btn-primary">
                Créer un compte
              </a>
            </div>
          )}
        </nav>
      )}
    </header>
  )
}
