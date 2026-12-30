import { useEffect, useState } from 'react'
import { LogOut, Menu, X } from 'lucide-react'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import { api } from '@/lib/api.js'
import { feedbackMessages, notifyAfterNavigation, notifyError } from '@/lib/feedback.js'

const studentLinks = [
  { label: 'Découvrir les sorties', href: '/sorties' },
  { label: 'Mes réservations', href: '/reservations' },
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

  function linkClass(href) {
    const active = href === currentPath || (href === '/sorties' && currentPath.startsWith('/sorties/'))
    return `rounded-sm border-b py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500 ${active ? 'border-campus-teal-500 text-campus-teal-500' : 'border-transparent text-slate-300 hover:text-white'}`
  }

  return (
    <header className="relative z-20 border-b border-white/10 bg-campus-navy-950 text-white">
      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <CampusGoBrand />

        <nav aria-label="Navigation etudiant" className="hidden items-center gap-6 xl:gap-8 lg:flex">
          {studentLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={link.href === currentPath || (link.href === '/sorties' && currentPath.startsWith('/sorties/')) ? 'page' : undefined}
              className={linkClass(link.href)}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <>
              <a href="/profil" title="Profil" className="inline-flex min-h-11 max-w-56 items-center gap-2.5 rounded-full border border-white/10 bg-white/5 py-1 pl-1.5 pr-4">
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-campus-teal-500/40 bg-campus-teal-500/10 text-sm font-semibold text-campus-teal-300">
                  {initials}
                </span>
                <span className="truncate text-sm font-semibold">{displayName}</span>
              </a>
              <span aria-hidden="true" className="mx-1 h-6 w-px bg-white/15" />
              <button onClick={logout} className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-500" type="button">
                <LogOut aria-hidden="true" size={16} />
                D&eacute;connexion
              </button>
            </>
          ) : (
            <>
              <a href="/connexion" className="rounded-full px-3 py-2 text-sm font-semibold text-slate-300 transition hover:text-white">Connexion</a>
              <a href="/inscription" className="inline-flex min-h-10 items-center justify-center rounded-full bg-campus-teal-500 px-4 text-sm font-semibold text-campus-navy-950 transition hover:bg-campus-teal-300">Cr&eacute;er un compte</a>
            </>
          )}
        </div>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="student-mobile-navigation"
          aria-label={menuOpen ? 'Fermer le menu etudiant' : 'Ouvrir le menu etudiant'}
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-11 place-items-center rounded-xl border border-white/10 text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-500 lg:hidden"
        >
          {menuOpen ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
        </button>
      </div>

      {menuOpen && (
        <nav id="student-mobile-navigation" aria-label="Navigation etudiant mobile" className="border-t border-white/10 px-5 pb-5 pt-3 sm:px-8 lg:hidden">
          {user && (
            <a href="/profil" title="Profil" className="mb-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border border-campus-teal-500/40 bg-campus-teal-500/10 text-sm font-semibold text-campus-teal-300">{initials}</span>
              <span className="min-w-0"><span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">Espace &eacute;tudiant</span><span className="mt-0.5 block truncate text-sm font-semibold">{displayName}</span></span>
            </a>
          )}
          <div className="flex flex-col">
            {studentLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                aria-current={link.href === currentPath || (link.href === '/sorties' && currentPath.startsWith('/sorties/')) ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={linkClass(link.href) + ' min-h-11'}
              >
                {link.label}
              </a>
            ))}
          </div>
          {user ? (
            <button onClick={logout} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-white/15 text-sm font-semibold text-slate-200 transition hover:border-campus-teal-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-500" type="button">
              <LogOut aria-hidden="true" size={16} />
              D&eacute;connexion
            </button>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
              <a href="/connexion" onClick={() => setMenuOpen(false)} className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/25 px-4 text-sm font-semibold">Connexion</a>
              <a href="/inscription" onClick={() => setMenuOpen(false)} className="inline-flex min-h-11 items-center justify-center rounded-full bg-campus-teal-500 px-4 text-sm font-semibold text-campus-navy-950">Cr&eacute;er un compte</a>
            </div>
          )}
        </nav>
      )}
    </header>
  )
}
