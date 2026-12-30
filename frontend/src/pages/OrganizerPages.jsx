import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CalendarDays,
  ClipboardList,
  Clock3,
  Download,
  LoaderCircle,
  LogOut,
  MapPin,
  Menu,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import ConfirmDialog from '@/components/common/ConfirmDialog.jsx'
import FormErrorSummary from '@/components/common/FormErrorSummary.jsx'
import logoIsgg from '@/assets/logo-isgg.png'
import { api } from '@/lib/api.js'
import { feedbackMessages, fieldErrorsFor, messageForError, notifyAfterNavigation, notifyError, notifySuccess } from '@/lib/feedback.js'
import { formatTicketNumber } from '@/lib/ticketFormat.js'

const primaryButton = 'cg-btn cg-btn-primary'
const secondaryButton = 'cg-btn cg-btn-secondary'
const dangerButton = 'cg-btn cg-btn-danger'
const inputClass = 'cg-field'
const spinnerClass = 'animate-spin motion-reduce:animate-none'
const sectionTitleClass = 'font-heading text-xl font-extrabold tracking-[-0.025em] text-campus-ink-950 sm:text-2xl'

function dateLabel(value) {
  return format(parseISO(value), 'd MMM yyyy', { locale: fr })
}

function localDate(value) {
  return value ? value.slice(0, 10) : ''
}

function localTime(value) {
  return value ? value.slice(0, 5) : ''
}

function ErrorBanner({ message }) {
  if (!message) return null
  return <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{message}</p>
}

function OrganizerLayout({ children, active = 'dashboard' }) {
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const initials = user ? `${user.prenom?.[0] ?? ''}${user.nom?.[0] ?? ''}`.toUpperCase() : ''
  const displayName = user ? `${user.nom} ${user.prenom}`.trim() : 'Espace organisateur'
  useEffect(() => {
    api.get('/auth/moi').then((currentUser) => {
      if (currentUser.role !== 'Organisateur') window.location.assign('/reservations')
      else setUser(currentUser)
    }).catch(() => window.location.assign('/connexion?retour=/organisateur')).finally(() => setAuthReady(true))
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

  const links = [
    { id: 'dashboard', label: 'Tableau de bord', href: '/organisateur' },
    { id: 'sorties', label: 'Mes sorties', href: '/organisateur/sorties' },
    { id: 'tickets', label: 'Tickets', href: '/organisateur/tickets' },
  ]
  return (
    <div className="flex min-h-screen flex-col bg-campus-sand-50 text-campus-ink-950">
      <a href="#contenu" className="cg-skip-link">Aller au contenu principal</a>
      <header className="relative z-20 border-b border-white/10 bg-campus-ink-950 text-white">
        <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <CampusGoBrand />
          <nav aria-label="Navigation organisateur" className="hidden items-center gap-8 lg:flex">
            {links.map((link) => (
              <a
                key={link.id}
                href={link.href}
                aria-current={active === link.id ? 'page' : undefined}
                className={`border-b-2 py-2 text-[15px] font-semibold transition-colors ${
                  active === link.id
                    ? 'border-campus-brand-500 text-campus-brand-400'
                    : 'border-transparent text-campus-sand-200 hover:text-white'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <div className="inline-flex min-h-11 max-w-56 items-center gap-2.5 rounded-full border border-white/15 bg-white/5 py-1 pl-1.5 pr-4">
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-campus-brand-500 text-sm font-bold text-campus-ink-950"
              >
                {initials || 'OR'}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold leading-5">{displayName}</span>
                <span className="block text-[13px] font-medium leading-4 text-campus-sand-300">Organisateur</span>
              </span>
            </div>
            <span aria-hidden="true" className="mx-1 h-6 w-px bg-white/15" />
            <button
              type="button"
              onClick={logout}
              aria-label="Déconnexion"
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-campus-sand-200 transition hover:bg-white/5 hover:text-white"
            >
              <LogOut aria-hidden="true" size={16} /> Déconnexion
            </button>
          </div>
          <button
            type="button"
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={menuOpen}
            aria-controls="organizer-mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className="grid size-11 place-items-center rounded-xl border border-white/10 text-white transition hover:bg-white/10 lg:hidden"
          >
            {menuOpen ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
          </button>
        </div>
        {menuOpen && (
          <nav
            id="organizer-mobile-navigation"
            aria-label="Navigation organisateur mobile"
            className="border-t border-white/10 px-5 pb-5 pt-3 sm:px-8 lg:hidden"
          >
            {user && (
              <div className="mb-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-campus-brand-500 text-sm font-bold text-campus-ink-950"
                >
                  {initials || 'OR'}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-white">{displayName}</span>
                  <span className="mt-0.5 block text-[13px] font-medium text-campus-sand-300">Organisateur</span>
                </span>
              </div>
            )}
            <div className="flex flex-col">
              {links.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  aria-current={active === link.id ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`flex min-h-11 items-center border-b border-white/10 text-[15px] font-semibold ${
                    active === link.id ? 'text-campus-brand-400' : 'text-campus-sand-100'
                  }`}
                >
                  {link.label}
                </a>
              ))}
            </div>
            <button type="button" onClick={logout} className="cg-btn cg-btn-outline-light mt-4 w-full">
              <LogOut aria-hidden="true" size={16} /> Déconnexion
            </button>
          </nav>
        )}
      </header>
      <main
        id="contenu"
        tabIndex={-1}
        className="mx-auto min-h-[65vh] w-full max-w-7xl flex-1 px-5 py-10 sm:px-8 sm:py-12 lg:px-12"
      >
        {authReady ? children : (
          <div role="status" className="flex items-center justify-center gap-3 py-24 text-sm text-campus-ink-600">
            <LoaderCircle aria-hidden="true" size={20} className={spinnerClass} /> Chargement de votre espace…
          </div>
        )}
      </main>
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
              <p className="mt-3 text-[15px] leading-7 text-campus-sand-200">Espace organisateur · ISGG Bénin</p>
            </div>
            <nav
              aria-label="Navigation de pied de page organisateur"
              className="flex flex-wrap gap-x-8 gap-y-3 text-[15px] font-semibold text-campus-sand-200"
            >
              <a className="py-1 transition-colors hover:text-campus-brand-400" href="/organisateur">Tableau de bord</a>
              <a className="py-1 transition-colors hover:text-campus-brand-400" href="/organisateur/sorties">Mes sorties</a>
              <a className="py-1 transition-colors hover:text-campus-brand-400" href="/organisateur/tickets">Tickets</a>
              <a className="py-1 transition-colors hover:text-campus-brand-400" href="/">Accueil public</a>
            </nav>
          </div>
          <div className="flex flex-col gap-2 pt-5 text-[13px] text-campus-sand-300 sm:flex-row sm:justify-between">
            <p>© {new Date().getFullYear()} CAMPUS GO</p>
            <p>Institut Supérieur de Génie Civil et de Gestion</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function StatusBadge({ status }) {
  const colors = {
    Brouillon: 'border-campus-sand-300 bg-campus-sand-100 text-campus-ink-700',
    Publiee: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    Complete: 'border-campus-ink-950 bg-campus-ink-950 text-white',
    Annulee: 'border-red-200 bg-red-50 text-red-800',
    Terminee: 'border-campus-brand-200 bg-campus-brand-50 text-campus-brand-800',
  }
  const labels = { Brouillon: 'Brouillon', Publiee: 'Publiée', Complete: 'Complète', Annulee: 'Annulée', Terminee: 'Terminée' }
  return <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-3 py-1 text-[13px] font-semibold ${colors[status] ?? colors.Brouillon}`}>{labels[status] ?? status}</span>
}

function DashboardMetric({ icon: Icon, label, value, caption, dark = false, accent = false }) {
  return (
    <article className={`flex min-h-40 flex-col justify-between rounded-[1.25rem] border p-5 sm:p-6 ${dark ? 'border-campus-ink-950 bg-campus-ink-950 text-white shadow-card' : 'cg-card'}`}>
      <div className="flex items-start justify-between gap-3">
        <p className={`max-w-[15rem] text-sm font-medium leading-5 ${dark ? 'text-campus-sand-200' : 'text-campus-ink-600'}`}>{label}</p>
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${dark ? 'bg-white/10 text-campus-brand-400' : 'bg-campus-brand-50 text-campus-brand-700'}`}>
          <Icon aria-hidden="true" size={18} />
        </span>
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
        <p className={`font-heading text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl ${accent ? 'text-campus-brand-700' : dark ? 'text-white' : 'text-campus-ink-950'}`}>{value}</p>
        {caption && <span className={`rounded-full px-2.5 py-1 text-[13px] font-semibold ${dark ? 'bg-white/10 text-campus-brand-300' : 'bg-campus-brand-50 text-campus-brand-800'}`}>{caption}</span>}
      </div>
    </article>
  )
}

export function OrganizerDashboardPage() {
  const [sorties, setSorties] = useState([])
  const [statistiques, setStatistiques] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get('/sorties/mes-sorties').then(setSorties).catch((cause) => setError(cause.message))
    api.get('/statistiques/organisateur').then(setStatistiques).catch((cause) => setError(cause.message))
  }, [])

  const publiees = statistiques?.sortiesPubliees ?? sorties.filter((sortie) => sortie.statut === 'Publiee').length
  const brouillons = statistiques?.sortiesBrouillon ?? sorties.filter((sortie) => sortie.statut === 'Brouillon').length
  const annulees = statistiques?.sortiesAnnulees ?? sorties.filter((sortie) => sortie.statut === 'Annulee').length
  const sortiesActives = [...(statistiques?.sorties ?? [])]
    .filter((sortie) => sortie.statut === 'Publiee' || sortie.statut === 'Complete')
    .sort((a, b) => a.dateSortie.localeCompare(b.dateSortie))
  const recentes = [...sorties]
    .sort((a, b) => (b.dateCreation ?? b.dateSortie).localeCompare(a.dateCreation ?? a.dateSortie))
    .slice(0, 5)

  return (
    <OrganizerLayout active="dashboard">
      <section className="flex flex-col justify-between gap-6 border-b border-campus-sand-200 pb-7 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <h1 className="cg-page-title">Tableau de bord</h1>
          <p className="cg-lead mt-3">
            Bienvenue dans votre espace organisateur. Gérez les sorties académiques que vous organisez.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <a href="/organisateur/sorties" className={`${secondaryButton} whitespace-nowrap`}>Voir toutes les sorties</a>
          <a href="/organisateur/sorties/nouveau" className={`${primaryButton} whitespace-nowrap`}>
            <Plus aria-hidden="true" size={17} /> Créer une sortie
          </a>
        </div>
      </section>

      <ErrorBanner message={error} />

      <section aria-label="Indicateurs de votre activité" className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardMetric icon={ClipboardList} label="Total des sorties" value={statistiques?.totalSorties ?? sorties.length} caption={publiees + ' en ligne'} />
        <DashboardMetric icon={Users} label="Réservations confirmées" value={statistiques?.totalReservationsConfirmees ?? '-'} caption="Validées" accent />
        <DashboardMetric icon={Clock3} label="En attente de paiement" value={statistiques?.reservationsEnAttentePaiement ?? '-'} caption="À suivre" />
        <DashboardMetric icon={Wallet} label="Montant encaissé" value={(statistiques ? Number(statistiques.montantTotalEncaisse).toLocaleString('fr-FR') : '-') + ' FCFA'} dark />
      </section>

      <p className="mt-4 text-sm text-campus-ink-700">
        État des sorties : <strong className="font-semibold text-campus-ink-950">{publiees} publiée(s)</strong>, {brouillons} brouillon(s), {annulees} annulée(s).
      </p>

      <section aria-labelledby="active-outings-title" className="mt-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="active-outings-title" className={sectionTitleClass}>Suivi des sorties actives</h2>
            <p className="mt-1 text-sm text-campus-ink-600">Inscriptions, paiements et places confirmées.</p>
          </div>
          <span className="text-[13px] font-semibold text-campus-ink-600">{sortiesActives.length} sortie(s) active(s)</span>
        </div>

        {statistiques && sortiesActives.length === 0 && (
          <div className="cg-card p-7 text-sm leading-6 text-campus-ink-700">
            Aucune sortie publiée pour le moment. Publiez une sortie pour suivre ses inscriptions ici.
          </div>
        )}
        {!statistiques && !error && (
          <p role="status" className="cg-card flex items-center justify-center gap-3 p-6 text-sm text-campus-ink-600">
            <LoaderCircle aria-hidden="true" size={19} className={spinnerClass} /> Chargement des statistiques...
          </p>
        )}
        {sortiesActives.length > 0 && (
          <div className="grid gap-4 lg:grid-cols-3">
            {sortiesActives.map((sortie) => {
              const pourcentage = sortie.nombrePlaces > 0
                ? Math.min(100, (sortie.reservationsConfirmees / sortie.nombrePlaces) * 100)
                : 0
              return (
                <article key={sortie.sortieId} className="cg-card flex flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[13px] font-semibold text-campus-ink-600">{dateLabel(sortie.dateSortie)}</p>
                    <StatusBadge status={sortie.statut} />
                  </div>
                  <h3 className="cg-h3 mt-4 min-h-12 leading-snug">{sortie.titre}</h3>
                  <div className="mt-5 flex items-center justify-between gap-3 text-[13px]">
                    <span className="text-campus-ink-600">Places confirmées</span>
                    <strong className="text-campus-ink-950">{sortie.reservationsConfirmees} / {sortie.nombrePlaces}</strong>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-campus-sand-100">
                    <div className="h-full rounded-full bg-campus-brand-500" style={{ width: pourcentage + '%' }} />
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-campus-sand-200 pt-4 text-[13px]">
                    <p>
                      <span className="text-campus-ink-600">En attente</span>
                      <strong className="mt-1 block text-sm text-campus-ink-950">{sortie.reservationsEnAttentePaiement}</strong>
                    </p>
                    <p>
                      <span className="text-campus-ink-600">Encaissé</span>
                      <strong className="mt-1 block text-sm text-campus-ink-950">{Number(sortie.montantEncaisse).toLocaleString('fr-FR')} FCFA</strong>
                    </p>
                  </div>
                  <a
                    href={'/organisateur/sorties/' + sortie.sortieId + '/participants'}
                    className={`${secondaryButton} cg-btn-sm mt-5 w-full`}
                  >
                    Participants <ArrowRight aria-hidden="true" size={15} />
                  </a>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="recent-outings-title" className="mt-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="recent-outings-title" className={sectionTitleClass}>Sorties récentes</h2>
          <a href="/organisateur/sorties" className="cg-link inline-flex items-center gap-1 text-sm">
            Toutes mes sorties <ArrowRight aria-hidden="true" size={16} />
          </a>
        </div>
        {recentes.length === 0 && !error ? (
          <div className="cg-card p-8 text-center">
            <p className="font-semibold text-campus-ink-950">Vous n’avez pas encore créé de sortie.</p>
            <a href="/organisateur/sorties/nouveau" className={`${primaryButton} mt-4`}>
              <Plus aria-hidden="true" size={16} /> Créer une sortie
            </a>
          </div>
        ) : (
          <div className="cg-card overflow-hidden">
            <div className="hidden grid-cols-[minmax(220px,1.5fr)_1fr_1fr_140px] gap-4 bg-campus-sand-50 px-5 py-3 text-[13px] font-bold uppercase tracking-wide text-campus-ink-600 sm:grid">
              <span>Sortie académique</span><span>Date</span><span>Lieu</span><span>Statut</span>
            </div>
            {recentes.map((sortie) => (
              <a
                href={'/organisateur/sorties/' + sortie.id + '/modifier'}
                key={sortie.id}
                className="grid gap-2 border-t border-campus-sand-200 px-5 py-4 transition hover:bg-campus-brand-50/40 sm:grid-cols-[minmax(220px,1.5fr)_1fr_1fr_140px] sm:items-center sm:gap-4"
              >
                <span className="font-semibold text-campus-ink-950">
                  {sortie.titre}
                  <small className="mt-1 block text-[13px] font-normal text-campus-ink-600">{sortie.typeSortie}</small>
                </span>
                <span className="flex items-center gap-2 text-sm text-campus-ink-700">
                  <CalendarDays aria-hidden="true" size={15} className="shrink-0 text-campus-brand-600" />{dateLabel(sortie.dateSortie)}
                </span>
                <span className="flex items-center gap-2 text-sm text-campus-ink-700">
                  <MapPin aria-hidden="true" size={15} className="shrink-0 text-campus-brand-600" />{sortie.lieu}
                </span>
                <span><StatusBadge status={sortie.statut} /></span>
              </a>
            ))}
          </div>
        )}
      </section>
    </OrganizerLayout>
  )
}

export function OrganizerOutingsPage() {
  const [sorties, setSorties] = useState([])
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('Toutes')
  const [busyId, setBusyId] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  async function refresh() {
    try { setSorties(await api.get('/sorties/mes-sorties')); setError('') }
    catch (cause) { setError(cause.message) }
  }
  useEffect(() => {
    api.get('/sorties/mes-sorties')
      .then(setSorties)
      .catch((cause) => setError(cause.message))
  }, [])
  const filtered = useMemo(() => sorties.filter((sortie) => {
    const matchesSearch = `${sortie.titre} ${sortie.lieu}`.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr'))
    return matchesSearch && (status === 'Toutes' || sortie.statut === status)
  }), [sorties, search, status])

  async function action(id, actionName) {
    setBusyId(id)
    try {
      if (actionName === 'publier' || actionName === 'annuler') await api.post(`/sorties/${id}/${actionName}`)
      else await api.delete(`/sorties/${id}`)
      const successMessage = {
        publier: feedbackMessages.outingPublished,
        annuler: feedbackMessages.outingCancelled,
        supprimer: feedbackMessages.outingDeleted,
      }[actionName]
      notifySuccess(successMessage)
      setConfirmation(null)
      await refresh()
    } catch (cause) {
      notifyError(cause)
    }
    finally { setBusyId(null) }
  }

  function askConfirmation(sortie, actionName) {
    const isDelete = actionName === 'supprimer'
    setConfirmation({
      id: sortie.id,
      actionName,
      title: isDelete ? feedbackMessages.confirmDeleteOutingTitle : feedbackMessages.confirmCancelOutingTitle,
      description: isDelete
        ? sortie.statut === 'Annulee'
          ? feedbackMessages.confirmDeleteCancelledOuting
          : feedbackMessages.confirmDeleteDraft
        : feedbackMessages.confirmCancelOuting,
      confirmLabel: isDelete ? 'Supprimer la sortie' : 'Annuler la sortie',
    })
  }

  return (
    <OrganizerLayout active="sorties">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="cg-page-title">Mes sorties</h1>
          <p className="cg-lead mt-3">Consultez et gérez les sorties académiques que vous organisez.</p>
        </div>
        <a href="/organisateur/sorties/nouveau" className={`${primaryButton} w-fit shrink-0 whitespace-nowrap`}>
          <Plus aria-hidden="true" size={17} /> Créer une sortie
        </a>
      </div>
      <ErrorBanner message={error} />
      <div className="cg-card mt-7 grid gap-3 p-4 md:grid-cols-[minmax(220px,1fr)_220px]">
        <label className="relative">
          <span className="sr-only">Rechercher par titre ou lieu</span>
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-campus-ink-500">
            <Search aria-hidden="true" size={17} />
          </span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className={`${inputClass} mt-0 pl-11`}
            placeholder="Rechercher par titre ou lieu…"
          />
        </label>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className={`${inputClass} mt-0`}
          aria-label="Filtrer par statut"
        >
          <option value="Toutes">Statut : Tous</option>
          <option value="Brouillon">Brouillon</option>
          <option value="Publiee">Publiée</option>
          <option value="Complete">Complète</option>
          <option value="Annulee">Annulée</option>
          <option value="Terminee">Terminée</option>
        </select>
      </div>
      {filtered.length === 0 && !error ? (
        <div className="cg-card mt-6 p-9 text-center text-sm text-campus-ink-700">
          {sorties.length ? 'Aucune sortie ne correspond à ces critères.' : 'Aucune sortie pour le moment. Créez votre première sortie.'}
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {filtered.map((sortie) => (
            <article key={sortie.id} className="cg-card-elevated overflow-hidden">
              {sortie.imageUrl && <img src={sortie.imageUrl} alt={`Illustration : ${sortie.titre}`} className="h-48 w-full object-cover" />}
              <div className="flex items-start justify-between gap-4 border-b border-campus-sand-200 bg-campus-sand-50 px-5 py-5">
                <div>
                  <p className="text-[13px] font-semibold uppercase tracking-wide text-campus-brand-700">{sortie.typeSortie}</p>
                  <h2 className="cg-h3 mt-2 leading-snug">{sortie.titre}</h2>
                </div>
                <StatusBadge status={sortie.statut} />
              </div>
              <div className="p-5">
                <p className="flex items-center gap-2 text-sm text-campus-ink-700">
                  <CalendarDays aria-hidden="true" size={16} className="shrink-0 text-campus-brand-600" />
                  {dateLabel(sortie.dateSortie)} <span className="mx-1">·</span>
                  <MapPin aria-hidden="true" size={16} className="shrink-0 text-campus-brand-600" />
                  {sortie.lieu}
                </p>
                <p className="mt-4 line-clamp-2 text-sm leading-6 text-campus-ink-700">{sortie.description}</p>
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-campus-sand-50 p-4 text-sm">
                  <div>
                    <span className="text-[13px] text-campus-ink-600">Places</span>
                    <p className="mt-1 font-semibold text-campus-ink-950">{sortie.nombrePlaces}</p>
                  </div>
                  <div>
                    <span className="text-[13px] text-campus-ink-600">Frais</span>
                    <p className="mt-1 font-semibold text-campus-ink-950">{sortie.prix === 0 ? 'Gratuit' : `${Number(sortie.prix).toLocaleString('fr-FR')} FCFA`}</p>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-campus-sand-200 pt-4">
                  <a href={`/organisateur/sorties/${sortie.id}/modifier`} className={`${secondaryButton} cg-btn-sm`}>
                    <Pencil aria-hidden="true" size={15} /> Modifier
                  </a>
                  <a href={`/organisateur/sorties/${sortie.id}/participants`} className={`${secondaryButton} cg-btn-sm`}>
                    <Users aria-hidden="true" size={15} /> Participants
                  </a>
                  {sortie.statut === 'Brouillon' && (
                    <button type="button" disabled={busyId === sortie.id} onClick={() => action(sortie.id, 'publier')} className={`${primaryButton} cg-btn-sm`}>
                      <Send aria-hidden="true" size={15} /> Publier
                    </button>
                  )}
                  {['Brouillon', 'Publiee', 'Complete'].includes(sortie.statut) && (
                    <button type="button" disabled={busyId === sortie.id} onClick={() => askConfirmation(sortie, 'annuler')} className={`${dangerButton} cg-btn-sm`}>
                      <Ban aria-hidden="true" size={15} /> Annuler
                    </button>
                  )}
                  {['Brouillon', 'Annulee'].includes(sortie.statut) && (
                    <button type="button" disabled={busyId === sortie.id} onClick={() => askConfirmation(sortie, 'supprimer')} className={`${dangerButton} cg-btn-sm ml-auto`}>
                      <Trash2 aria-hidden="true" size={15} /> Supprimer
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={Boolean(confirmation)}
        title={confirmation?.title ?? ''}
        description={confirmation?.description ?? ''}
        confirmLabel={confirmation?.confirmLabel ?? 'Confirmer'}
        danger
        busy={busyId !== null}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => confirmation && action(confirmation.id, confirmation.actionName)}
      />
    </OrganizerLayout>
  )
}

export function OrganizerParticipantsPage({ id }) {
  const [sorties, setSorties] = useState([])
  const [sortie, setSortie] = useState(null)
  const [participants, setParticipants] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [filiereFiltre, setFiliereFiltre] = useState('')

  useEffect(() => {
    let actif = true
    Promise.all([
      api.get('/sorties/mes-sorties'),
      api.get(`/sorties/${id}/participants`),
    ]).then(([mesSorties, tickets]) => {
      if (!actif) return
      setSorties(mesSorties)
      setSortie(mesSorties.find((item) => item.id === Number(id)) ?? null)
      setParticipants(tickets)
      setError('')
    }).catch((cause) => {
      if (actif) setError(cause.message)
    }).finally(() => {
      if (actif) setLoading(false)
    })
    return () => { actif = false }
  }, [id])

  const filieres = [...new Set(participants.map((item) => item.filiere))].sort((a, b) => a.localeCompare(b, 'fr'))
  const participantsFiltres = filiereFiltre
    ? participants.filter((item) => item.filiere === filiereFiltre)
    : participants
  return (
    <OrganizerLayout active="sorties">
      <a href="/organisateur/sorties" className="cg-link inline-flex items-center gap-2 text-sm">
        <ArrowLeft aria-hidden="true" size={16} /> Mes sorties
      </a>
      <div className="mt-4">
        <h1 className="cg-page-title">Participants</h1>
        <p className="cg-lead mt-3">Consultez les étudiants inscrits à cette sortie et filtrez la liste par filière.</p>
      </div>
      <ErrorBanner message={error} />
      {loading ? (
        <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm text-campus-ink-600">
          <LoaderCircle aria-hidden="true" size={20} className={spinnerClass} /> Chargement des participants…
        </div>
      ) : (
        <>
          <div className="cg-card mt-7 grid gap-4 p-4 sm:grid-cols-2 sm:items-end">
            <label className="cg-label">
              Sortie
              <select
                value={String(sortie?.id ?? '')}
                onChange={(event) => window.location.assign(`/organisateur/sorties/${event.target.value}/participants`)}
                className={inputClass}
              >
                <option value="" disabled>Choisir une sortie</option>
                {sorties.map((item) => <option key={item.id} value={item.id}>{item.titre}</option>)}
              </select>
            </label>
            <label className="cg-label">
              Filière
              <select value={filiereFiltre} onChange={(event) => setFiliereFiltre(event.target.value)} className={inputClass}>
                <option value="">Toutes les filières</option>
                {filieres.map((filiere) => <option key={filiere} value={filiere}>{filiere}</option>)}
              </select>
            </label>
          </div>
          {participantsFiltres.length === 0 ? (
            <div className="cg-card mt-7 p-8 text-center">
              <p className="font-semibold text-campus-ink-950">Aucun participant pour cette sélection.</p>
              <p className="mt-2 text-sm text-campus-ink-700">Les participants apparaîtront après confirmation du paiement.</p>
            </div>
          ) : (
            <div className="cg-card mt-7 overflow-hidden">
              <div className="hidden grid-cols-[minmax(180px,1.3fr)_minmax(150px,1fr)_minmax(100px,0.7fr)] gap-4 bg-campus-sand-50 px-5 py-3 text-[13px] font-bold uppercase tracking-wide text-campus-ink-600 md:grid">
                <span>Étudiant</span><span>Matricule</span><span>Filière et niveau</span>
              </div>
              {participantsFiltres.map((participant) => (
                <article
                  key={participant.reservationId}
                  className="grid gap-2 border-t border-campus-sand-200 px-5 py-4 md:grid-cols-[minmax(180px,1.3fr)_minmax(150px,1fr)_minmax(100px,0.7fr)] md:items-center md:gap-4"
                >
                  <p className="font-semibold text-campus-ink-950">{participant.prenom} {participant.nom}</p>
                  <p className="text-sm text-campus-ink-700">{participant.matricule}</p>
                  <p className="text-sm text-campus-ink-700">{participant.filiere} · {participant.niveau}</p>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </OrganizerLayout>
  )
}

export function OrganizerTicketsPage() {
  const [sorties, setSorties] = useState([])
  const [sortieId, setSortieId] = useState('')
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filiereFiltre, setFiliereFiltre] = useState('')

  useEffect(() => {
    let actif = true
    api.get('/sorties/mes-sorties').then((items) => {
      if (!actif) return
      setSorties(items)
      setSortieId(items.length ? String(items[0].id) : '')
    }).catch((cause) => {
      if (actif) setError(cause.message)
    }).finally(() => {
      if (actif) setLoading(false)
    })
    return () => { actif = false }
  }, [])

  useEffect(() => {
    if (!sortieId) return
    let actif = true
    api.get(`/sorties/${sortieId}/tickets`).then((items) => {
      if (!actif) return
      setTickets(items)
      setError('')
    }).catch((cause) => {
      if (actif) setError(cause.message)
    }).finally(() => {
      if (actif) setLoading(false)
    })
    return () => { actif = false }
  }, [sortieId])

  const sortieSelectionnee = sorties.find((item) => String(item.id) === sortieId)
  const filieres = [...new Set(tickets.map((ticket) => ticket.filiere))].sort((a, b) => a.localeCompare(b, 'fr'))
  const ticketsFiltres = filiereFiltre ? tickets.filter((ticket) => ticket.filiere === filiereFiltre) : tickets
  const urlPdf = `/api/sorties/${sortieId}/tickets/pdf${filiereFiltre ? `?filiere=${encodeURIComponent(filiereFiltre)}` : ''}`
  const prixSortie = `${Number(sortieSelectionnee?.prix ?? 0).toLocaleString('fr-FR')} FCFA`

  return (
    <OrganizerLayout active="tickets">
      <div>
        <h1 className="cg-page-title">Tickets des sorties</h1>
        <p className="cg-lead mt-3">Consultez les participants avec un ticket et téléchargez leur liste.</p>
      </div>
      <ErrorBanner message={error} />

      <section className="cg-card-elevated mt-7 p-5 sm:p-7">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-end">
          <label className="cg-label">
            Sélectionner une sortie
            <select
              value={sortieId}
              onChange={(event) => { setSortieId(event.target.value); setFiliereFiltre(''); setTickets([]); setLoading(Boolean(event.target.value)) }}
              className={`${inputClass} min-h-14 text-base`}
            >
              <option value="">Choisir une sortie à consulter</option>
              {sorties.map((item) => <option key={item.id} value={item.id}>{item.titre}</option>)}
            </select>
            <span className="cg-hint">Changez cette sélection pour consulter une autre sortie.</span>
          </label>
          <div className="rounded-2xl bg-campus-ink-950 px-5 py-4 text-white">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-campus-brand-300">Prix de la sortie</p>
            <p className="mt-1 font-heading text-2xl font-extrabold tracking-[-0.025em]">{prixSortie}</p>
          </div>
        </div>

        {sortieSelectionnee && (
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-campus-sand-200 pt-4 text-sm text-campus-ink-700">
            <span className="font-semibold text-campus-ink-950">{sortieSelectionnee.titre}</span>
            <span className="inline-flex items-center gap-2">
              <CalendarDays aria-hidden="true" size={15} className="text-campus-brand-600" />{dateLabel(sortieSelectionnee.dateSortie)}
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin aria-hidden="true" size={15} className="text-campus-brand-600" />{sortieSelectionnee.lieu}
            </span>
          </div>
        )}

        <div className="mt-5 grid gap-4 border-t border-campus-sand-200 pt-5 sm:grid-cols-[minmax(180px,260px)_1fr] sm:items-end">
          <label className="cg-label">
            Filtrer par filière
            <select value={filiereFiltre} onChange={(event) => setFiliereFiltre(event.target.value)} className={inputClass}>
              <option value="">Toutes les filières</option>
              {filieres.map((filiere) => <option key={filiere} value={filiere}>{filiere}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-campus-ink-700">
              <span className="font-bold text-campus-ink-950">{ticketsFiltres.length}</span> ticket{ticketsFiltres.length === 1 ? '' : 's'} dans cette sélection
            </p>
            {sortieId && (
              <a href={urlPdf} className={`${primaryButton} min-h-12`}>
                <Download aria-hidden="true" size={17} /> Télécharger la liste PDF
              </a>
            )}
          </div>
        </div>
      </section>

      {loading ? (
        <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm text-campus-ink-600">
          <LoaderCircle aria-hidden="true" size={20} className={spinnerClass} /> Chargement des tickets…
        </div>
      ) : !sortieId ? (
        <div className="cg-card mt-7 p-8 text-center">
          <p className="font-semibold text-campus-ink-950">Aucune sortie disponible.</p>
        </div>
      ) : ticketsFiltres.length === 0 ? (
        <div className="cg-card mt-7 p-10 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-campus-brand-50 text-campus-brand-700">
            <Users aria-hidden="true" size={22} />
          </div>
          <p className="mt-4 font-semibold text-campus-ink-950">Aucun ticket pour cette sélection.</p>
          <p className="mt-2 text-sm text-campus-ink-700">Les participants apparaîtront ici après confirmation de leur paiement.</p>
        </div>
      ) : (
        <div className="cg-card mt-6 overflow-hidden">
          <div className="flex items-center justify-between border-b border-campus-sand-200 bg-campus-sand-50 px-5 py-4">
            <h2 className="font-heading text-lg font-extrabold tracking-[-0.025em] text-campus-ink-950">Participants avec ticket</h2>
            <span className="rounded-full bg-campus-brand-50 px-3 py-1 text-[13px] font-bold text-campus-brand-800">
              {ticketsFiltres.length} confirmé{ticketsFiltres.length === 1 ? '' : 's'}
            </span>
          </div>
          <div className="hidden grid-cols-[minmax(190px,1.1fr)_minmax(160px,1fr)_minmax(130px,0.8fr)] gap-4 bg-campus-sand-50 px-5 py-3 text-[13px] font-bold uppercase tracking-wide text-campus-ink-600 md:grid">
            <span>N° ticket</span><span>Étudiant · matricule</span><span>Filière · niveau</span>
          </div>
          {ticketsFiltres.map((ticket) => (
            <article
              key={ticket.id}
              className="grid gap-3 border-t border-campus-sand-200 px-5 py-4 md:grid-cols-[minmax(190px,1.1fr)_minmax(160px,1fr)_minmax(130px,0.8fr)] md:items-center"
            >
              <div>
                <span className="inline-flex rounded-lg border border-campus-brand-200 bg-campus-brand-50 px-3 py-2 font-mono text-sm font-bold tracking-[0.1em] text-campus-brand-900">
                  {formatTicketNumber(ticket.numero)}
                </span>
              </div>
              <p className="font-semibold text-campus-ink-950">
                {ticket.prenom} {ticket.nom}
                <span className="mt-1 block text-[13px] font-normal text-campus-ink-600">{ticket.matricule}</span>
              </p>
              <p className="text-sm text-campus-ink-700">{ticket.filiere} · {ticket.niveau}</p>
            </article>
          ))}
        </div>
      )}
    </OrganizerLayout>
  )
}

const emptyForm = {
  titre: '', description: '', typeSortie: '', lieu: '', dateSortie: '', heureDebut: '', heureFin: '', dateRetour: '', dateLimiteReservation: '', nombrePlaces: '', publicConcerne: '', prix: '1000',
}

function formatRequest(data) {
  const dateSortie = data.get('dateSortie')
  const dateRetour = data.get('dateRetour')
  const heureFin = data.get('heureFin')
  return {
    titre: data.get('titre').trim(),
    description: data.get('description').trim(),
    typeSortie: data.get('typeSortie'),
    lieu: data.get('lieu').trim(),
    dateSortie: `${dateSortie}T00:00:00Z`,
    heureDebut: data.get('heureDebut'),
    heureFin: heureFin || null,
    dateRetour: dateRetour ? `${dateRetour}T00:00:00Z` : null,
    dateLimiteReservation: `${data.get('dateLimiteReservation')}T00:00:00Z`,
    nombrePlaces: Number(data.get('nombrePlaces')),
    publicConcerne: data.get('publicConcerne').trim(),
    prix: Number(data.get('prix')),
  }
}

function initialForm(sortie) {
  return sortie ? {
    titre: sortie.titre,
    description: sortie.description,
    typeSortie: sortie.typeSortie,
    lieu: sortie.lieu,
    dateSortie: localDate(sortie.dateSortie),
    heureDebut: localTime(sortie.heureDebut),
    heureFin: localTime(sortie.heureFin),
    dateRetour: localDate(sortie.dateRetour),
    dateLimiteReservation: localDate(sortie.dateLimiteReservation),
    nombrePlaces: String(sortie.nombrePlaces),
    publicConcerne: sortie.publicConcerne,
    prix: String(sortie.prix),
  } : emptyForm
}

export function OrganizerOutingFormPage({ id }) {
  const editing = Boolean(id)
  const [sortie, setSortie] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(editing)
  const [imageUrl, setImageUrl] = useState(null)
  const [imageFile, setImageFile] = useState(null)
  const [imageRemoved, setImageRemoved] = useState(false)
  const [imagePreview, setImagePreview] = useState(null)
  const previewUrl = useRef(null)
  useEffect(() => {
    return () => { if (previewUrl.current) URL.revokeObjectURL(previewUrl.current) }
  }, [])
  useEffect(() => {
    if (!editing) return
    api.get('/sorties/mes-sorties').then((sorties) => {
      const found = sorties.find((item) => item.id === Number(id))
      if (!found) {
        setError(feedbackMessages.outingMissing)
        return
      }
      setSortie(found)
      setForm(initialForm(found))
      setImageUrl(found.imageUrl)
    }).catch((cause) => setError(cause.message)).finally(() => setLoading(false))
  }, [editing, id])

  function change(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[name.toLowerCase()]
      return next
    })
    setError('')
  }

  function chooseImage(file) {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current)
    previewUrl.current = file ? URL.createObjectURL(file) : null
    setImagePreview(previewUrl.current)
    setImageFile(file)
  }

  async function submit(event) {
    event.preventDefault()
    const publish = event.nativeEvent.submitter?.value === 'publish'
    setError('')
    setFieldErrors({})
    setBusy(true)
    const formElement = event.currentTarget instanceof HTMLFormElement
      ? event.currentTarget
      : event.currentTarget.form
    const payload = formatRequest(new FormData(formElement))
    try {
      let saved
      if (sortie?.id) {
        saved = await api.put(`/sorties/${sortie.id}`, payload)
      } else {
        saved = await api.post('/sorties', payload)
      }
      setSortie(saved)
      if (imageFile) {
        saved = await api.upload(`/sorties/${saved.id}/image`, imageFile)
        chooseImage(null)
        setImageRemoved(false)
      } else if (imageRemoved && saved.imageUrl) {
        saved = await api.delete(`/sorties/${saved.id}/image`)
        setImageRemoved(false)
      }
      setSortie(saved)
      setImageUrl(saved.imageUrl)
      if (publish && saved.statut === 'Brouillon') {
        await api.post(`/sorties/${saved.id}/publier`)
      }
      notifyAfterNavigation('success', publish
        ? feedbackMessages.outingPublished
        : editing ? feedbackMessages.outingUpdated : feedbackMessages.outingCreated)
      window.location.assign('/organisateur/sorties')
    } catch (cause) {
      const errors = fieldErrorsFor(cause)
      setFieldErrors(errors)
      setError(Object.keys(errors).length ? '' : messageForError(cause))
    } finally { setBusy(false) }
  }

  return (
    <OrganizerLayout active="sorties">
      {loading ? (
        <div role="status" className="flex items-center justify-center gap-3 py-20 text-sm text-campus-ink-600">
          <LoaderCircle aria-hidden="true" size={20} className={spinnerClass} /> Chargement de la sortie…
        </div>
      ) : (
        <>
          <a href="/organisateur/sorties" className="cg-link inline-flex items-center gap-2 text-sm">
            <ArrowLeft aria-hidden="true" size={16} /> Mes sorties
          </a>
          <div className="mx-auto mt-4 max-w-4xl">
            <h1 className="cg-page-title">{editing ? 'Modifier une sortie' : 'Créer une sortie'}</h1>
            <p className="cg-lead mt-3">Renseignez les informations utiles aux étudiants.</p>
            <ErrorBanner message={error} />
            <form onSubmit={submit} className="cg-card-elevated mt-6 p-5 sm:p-8">
              <FormErrorSummary errors={fieldErrors} />
              <FormSection title="Informations générales">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Titre de la sortie">
                    <input required maxLength="150" name="titre" value={form.titre} onChange={change} className={inputClass} placeholder="Ex. Visite du Port autonome de Cotonou" />
                  </Field>
                  <Field label="Type de sortie">
                    <select required name="typeSortie" value={form.typeSortie} onChange={change} className={inputClass}>
                      <option value="">Choisir un type</option>
                      <option>Visite académique</option>
                      <option>Voyage d’étude</option>
                      <option>Conférence</option>
                      <option>Excursion</option>
                      <option>Autre</option>
                    </select>
                  </Field>
                  <Field label="Lieu de la sortie" className="sm:col-span-2">
                    <input required maxLength="200" name="lieu" value={form.lieu} onChange={change} className={inputClass} placeholder="Ex. Port autonome de Cotonou, Bénin" />
                  </Field>
                  <Field label="Description détaillée" className="sm:col-span-2">
                    <textarea required name="description" value={form.description} onChange={change} rows="5" className={`${inputClass} py-3`} placeholder="Objectifs pédagogiques, programme et consignes utiles aux étudiants…" />
                  </Field>
                </div>
              </FormSection>
              <FormSection title="Image de la sortie">
                <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(220px,0.8fr)] sm:items-start">
                  <Field label="Ajouter une image (JPG, PNG ou WebP, 5 Mo maximum)">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => { const file = event.target.files?.[0] ?? null; chooseImage(file); if (file) setImageRemoved(false) }}
                      className={inputClass}
                    />
                    <span className="cg-hint">L’image apparaîtra sur la fiche publique de la sortie.</span>
                  </Field>
                  {(imagePreview || (!imageRemoved && imageUrl)) && (
                    <div className="relative overflow-hidden rounded-2xl border border-campus-sand-200 bg-campus-sand-50">
                      <img src={imagePreview || imageUrl} alt="Aperçu de l’image de la sortie" className="h-48 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => { chooseImage(null); setImageRemoved(true); setImageUrl(null) }}
                        className="cg-btn cg-btn-danger cg-btn-sm absolute right-3 top-3 bg-white shadow-sm"
                      >
                        Retirer l’image
                      </button>
                    </div>
                  )}
                </div>
              </FormSection>
              <FormSection title="Date et organisation">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Date de départ">
                    <input required type="date" name="dateSortie" value={form.dateSortie} onChange={change} className={inputClass} />
                  </Field>
                  <Field label="Heure de départ">
                    <input required type="time" name="heureDebut" value={form.heureDebut} onChange={change} className={inputClass} />
                  </Field>
                  <Field label="Date de retour">
                    <input type="date" name="dateRetour" value={form.dateRetour} onChange={change} className={inputClass} />
                  </Field>
                  <Field label="Heure de retour">
                    <input type="time" name="heureFin" value={form.heureFin} onChange={change} className={inputClass} />
                  </Field>
                  <Field label="Date limite de réservation">
                    <input required type="date" name="dateLimiteReservation" value={form.dateLimiteReservation} onChange={change} className={inputClass} />
                  </Field>
                </div>
              </FormSection>
              <FormSection title="Participants">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Nombre total de places">
                    <input required type="number" min="1" max="100000" name="nombrePlaces" value={form.nombrePlaces} onChange={change} className={inputClass} placeholder="Ex. 40" />
                  </Field>
                  <Field label="Public concerné">
                    <input required maxLength="150" name="publicConcerne" value={form.publicConcerne} onChange={change} className={inputClass} placeholder="Ex. GI, GC et GE · niveaux 1 à 3" />
                  </Field>
                </div>
              </FormSection>
              <FormSection title="Tarif et paiement">
                <div className="space-y-4">
                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-campus-sand-200 bg-campus-sand-50 p-4 transition hover:border-campus-brand-400 hover:bg-campus-brand-50/40">
                    <input
                      type="checkbox"
                      checked={Number(form.prix) === 0}
                      onChange={(event) => setForm((current) => ({ ...current, prix: event.target.checked ? '0' : current.prix === '0' ? '1000' : current.prix }))}
                      className="mt-1 size-5 accent-campus-brand-600"
                    />
                    <span>
                      <strong className="block text-sm font-semibold text-campus-ink-950">Sortie gratuite</strong>
                      <span className="mt-1 block text-sm font-normal text-campus-ink-700">Les étudiants pourront réserver sans paiement.</span>
                    </span>
                  </label>
                  {Number(form.prix) === 0 ? (
                    <input type="hidden" name="prix" value="0" />
                  ) : (
                    <Field label="Frais de participation (FCFA)">
                      <input required type="number" min="1" max="10000000" step="1" name="prix" value={form.prix} onChange={change} className={inputClass} />
                      <span className="cg-hint">Saisissez le montant demandé à chaque participant.</span>
                    </Field>
                  )}
                </div>
              </FormSection>
              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-campus-sand-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <a href="/organisateur/sorties" className="cg-btn cg-btn-ghost">Annuler</a>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button disabled={busy} type="submit" value="draft" className={secondaryButton}>
                    {busy ? (
                      <>
                        <LoaderCircle aria-hidden="true" size={17} className={spinnerClass} /> Enregistrement…
                      </>
                    ) : 'Enregistrer en brouillon'}
                  </button>
                  {(!editing || sortie?.statut === 'Brouillon') && (
                    <button disabled={busy} type="submit" value="publish" className={primaryButton}>
                      {busy ? (
                        <>
                          <LoaderCircle aria-hidden="true" size={17} className={spinnerClass} /> Publication…
                        </>
                      ) : (
                        <>
                          Publier la sortie <ArrowRight aria-hidden="true" size={16} />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </>
      )}
    </OrganizerLayout>
  )
}

function FormSection({ title, children }) {
  return (
    <section className="border-b border-campus-sand-200 py-6 first:pt-0 last:border-0">
      <h2 className={`${sectionTitleClass} mb-5`}>{title}</h2>
      {children}
    </section>
  )
}

function Field({ label, className = '', children }) {
  return (
    <label className={`block ${className}`}>
      <span className="cg-label">{label}</span>
      {children}
    </label>
  )
}
