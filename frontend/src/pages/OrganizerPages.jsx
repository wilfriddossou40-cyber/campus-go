import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Ban, CalendarDays, ClipboardList, Clock3, Download, LogOut, MapPin, Pencil, Plus, Search, Send, Trash2, Users, Wallet } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import ConfirmDialog from '@/components/common/ConfirmDialog.jsx'
import FormErrorSummary from '@/components/common/FormErrorSummary.jsx'
import { api } from '@/lib/api.js'
import { feedbackMessages, fieldErrorsFor, messageForError, notifyAfterNavigation, notifyError, notifySuccess } from '@/lib/feedback.js'
import { formatTicketNumber } from '@/lib/ticketFormat.js'

const primaryButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-semibold text-campus-navy-950 transition hover:-translate-y-0.5 hover:bg-campus-teal-300 disabled:cursor-wait disabled:opacity-60'
const secondaryButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-campus-slate-200 bg-white px-5 text-sm font-semibold text-campus-navy-950 transition hover:border-campus-teal-500 hover:bg-campus-teal-50 disabled:opacity-60'
const dangerButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50'
const inputClass = 'mt-2 min-h-11 w-full rounded-xl border border-campus-slate-200 bg-slate-50 px-4 text-sm text-campus-navy-950 outline-none transition focus:border-campus-teal-500 focus:ring-4 focus:ring-campus-teal-500/15'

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
  return <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{message}</p>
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
  return <div className="min-h-screen bg-slate-50 text-campus-navy-950">
    <header className="relative z-20 bg-campus-navy-950 text-white">
      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <CampusGoBrand />
        <nav aria-label="Navigation organisateur" className="hidden items-center gap-9 md:flex">{links.map((link) => <a key={link.id} href={link.href} className={`border-b py-2 text-sm font-semibold transition-colors ${active === link.id ? 'border-campus-teal-500 text-campus-teal-500' : 'border-transparent text-slate-300 hover:text-white'}`}>{link.label}</a>)}</nav>
        <div className="hidden items-center gap-3 sm:flex">
          <div className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-white/15 bg-white/5 py-1 pl-1.5 pr-3.5 text-white">
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-campus-teal-500/40 bg-campus-teal-500/10 text-xs font-semibold text-campus-teal-300">{initials || 'OR'}</span>
            <span className="max-w-40 truncate text-xs font-semibold">{displayName}</span>
          </div>
          <span aria-hidden="true" className="h-6 w-px bg-white/15" />
          <button type="button" onClick={logout} aria-label="D&eacute;connexion" className="inline-flex min-h-10 items-center gap-2 rounded-full px-2 text-sm font-semibold text-slate-300 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-500"><LogOut aria-hidden="true" size={16} /> D&eacute;connexion</button>
        </div>
        <button type="button" aria-label="Ouvrir le menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="grid size-11 place-items-center rounded-lg hover:bg-white/10 md:hidden"><span className="text-xl">{menuOpen ? '×' : '☰'}</span></button>
      </div>
      {menuOpen && <nav aria-label="Navigation organisateur mobile" className="border-t border-white/10 px-5 pb-5 pt-2 md:hidden">{links.map((link) => <a key={link.id} href={link.href} className="block border-b border-white/10 py-3 text-sm font-semibold">{link.label}</a>)}<button type="button" onClick={logout} className="pt-4 text-sm font-semibold text-slate-200">Déconnexion</button></nav>}
    </header>
    <main className="mx-auto min-h-[65vh] max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-12">{authReady ? children : <div className="py-24 text-center text-sm text-slate-500">Chargement de votre espace…</div>}</main>
    <footer className="bg-campus-navy-950 text-white"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 px-5 py-8 text-sm sm:flex-row sm:items-center sm:px-8 lg:px-12"><div><CampusGoBrand /><p className="mt-3 text-xs text-slate-400">Espace organisateur · ISGG Bénin</p></div><nav className="flex flex-wrap gap-x-6 gap-y-3 font-semibold text-slate-300"><a href="/organisateur">Tableau de bord</a><a href="/organisateur/sorties">Mes sorties</a><a href="/organisateur/tickets">Tickets</a><a href="/">Accueil public</a></nav><p className="text-xs text-slate-400">© {new Date().getFullYear()} CAMPUS GO</p></div></footer>
  </div>
}

function StatusBadge({ status }) {
  const colors = {
    Brouillon: 'bg-slate-100 text-slate-700',
    Publiee: 'bg-campus-teal-50 text-campus-teal-700',
    Complete: 'bg-campus-navy-950 text-white',
    Annulee: 'bg-red-50 text-red-700',
    Terminee: 'bg-indigo-50 text-indigo-700',
  }
  const labels = { Brouillon: 'Brouillon', Publiee: 'Publiée', Complete: 'Complète', Annulee: 'Annulée', Terminee: 'Terminée' }
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${colors[status] ?? colors.Brouillon}`}>{labels[status] ?? status}</span>
}

function DashboardMetric({ icon: Icon, label, value, caption, dark = false, accent = false }) {
  return (
    <article className={'flex min-h-40 flex-col justify-between rounded-2xl border p-5 shadow-[0_8px_24px_rgba(16,38,63,0.04)] sm:p-6 ' + (dark ? 'border-campus-navy-950 bg-campus-navy-950 text-white' : 'border-campus-slate-200 bg-white text-campus-navy-950')}>
      <div className="flex items-start justify-between gap-3">
        <p className={'max-w-[15rem] text-sm font-medium leading-5 ' + (dark ? 'text-slate-300' : 'text-slate-600')}>{label}</p>
        <span className={'grid size-10 shrink-0 place-items-center rounded-xl ' + (dark ? 'bg-campus-navy-900 text-campus-teal-500' : 'bg-campus-teal-50 text-campus-teal-700')}><Icon aria-hidden="true" size={18} /></span>
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
        <p className={'text-3xl font-semibold tracking-tight sm:text-4xl ' + (accent ? 'text-campus-teal-700' : dark ? 'text-white' : 'text-campus-navy-950')}>{value}</p>
        {caption && <span className={'rounded-full px-2.5 py-1 text-[11px] font-semibold ' + (dark ? 'bg-campus-navy-900 text-campus-teal-300' : 'bg-campus-teal-50 text-campus-teal-700')}>{caption}</span>}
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
      <section className="flex flex-col justify-between gap-6 border-b border-campus-slate-200 pb-7 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-campus-teal-700">
            <span aria-hidden="true" className="h-px w-6 bg-campus-teal-500" />
            Espace organisateur &middot; ISGG
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-campus-navy-950 sm:text-5xl">Tableau de bord</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
            Bienvenue dans votre espace organisateur. G&eacute;rez les sorties acad&eacute;miques que vous organisez.
          </p>
        </div>
        <div className="flex flex-col gap-3 min-[420px]:flex-row">
          <a href="/organisateur/sorties" className={secondaryButton}>Voir toutes les sorties</a>
          <a href="/organisateur/sorties/nouveau" className={primaryButton}><Plus aria-hidden="true" size={17} /> Cr&eacute;er une sortie</a>
        </div>
      </section>

      <ErrorBanner message={error} />

      <section aria-label="Indicateurs de votre activit&eacute;" className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardMetric icon={ClipboardList} label="Total des sorties" value={statistiques?.totalSorties ?? sorties.length} caption={publiees + ' en ligne'} />
        <DashboardMetric icon={Users} label="R&eacute;servations confirm&eacute;es" value={statistiques?.totalReservationsConfirmees ?? '-'} caption="Valid&eacute;es" accent />
        <DashboardMetric icon={Clock3} label="En attente de paiement" value={statistiques?.reservationsEnAttentePaiement ?? '-'} caption="&Agrave; suivre" />
        <DashboardMetric icon={Wallet} label="Montant encaiss&eacute;" value={(statistiques ? Number(statistiques.montantTotalEncaisse).toLocaleString('fr-FR') : '-') + ' FCFA'} dark />
      </section>

      <p className="mt-4 text-sm text-slate-600">
        &Eacute;tat des sorties : <strong className="font-semibold text-campus-navy-950">{publiees} publi&eacute;e(s)</strong>, {brouillons} brouillon(s), {annulees} annul&eacute;e(s).
      </p>

      <section aria-labelledby="active-outings-title" className="mt-9">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="active-outings-title" className="text-xl font-semibold tracking-tight text-campus-navy-950">Suivi des sorties actives</h2>
            <p className="mt-1 text-sm text-slate-600">Inscriptions, paiements et places confirm&eacute;es.</p>
          </div>
          <span className="text-xs font-semibold text-slate-500">{sortiesActives.length} sortie(s) active(s)</span>
        </div>

        {statistiques && sortiesActives.length === 0 && (
          <div className="rounded-2xl border border-campus-slate-200 bg-white p-7 text-sm text-slate-600">
            Aucune sortie publi&eacute;e pour le moment. Publiez une sortie pour suivre ses inscriptions ici.
          </div>
        )}
        {!statistiques && !error && <p role="status" className="rounded-2xl border border-campus-slate-200 bg-white p-6 text-sm text-slate-600">Chargement des statistiques...</p>}
        {sortiesActives.length > 0 && (
          <div className="grid gap-4 lg:grid-cols-3">
            {sortiesActives.map((sortie) => {
              const pourcentage = sortie.nombrePlaces > 0
                ? Math.min(100, (sortie.reservationsConfirmees / sortie.nombrePlaces) * 100)
                : 0
              return (
                <article key={sortie.sortieId} className="flex flex-col rounded-2xl border border-campus-slate-200 bg-white p-5 shadow-[0_8px_24px_rgba(16,38,63,0.04)] sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-medium text-slate-500">{dateLabel(sortie.dateSortie)}</p>
                    <StatusBadge status={sortie.statut} />
                  </div>
                  <h3 className="mt-4 min-h-12 text-lg font-semibold leading-snug text-campus-navy-950">{sortie.titre}</h3>
                  <div className="mt-5 flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-600">Places confirm&eacute;es</span>
                    <strong className="text-campus-navy-950">{sortie.reservationsConfirmees} / {sortie.nombrePlaces}</strong>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-campus-teal-500" style={{ width: pourcentage + '%' }} />
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-campus-slate-200 pt-4 text-xs">
                    <p><span className="text-slate-500">En attente</span><strong className="mt-1 block text-sm text-campus-navy-950">{sortie.reservationsEnAttentePaiement}</strong></p>
                    <p><span className="text-slate-500">Encaiss&eacute;</span><strong className="mt-1 block text-sm text-campus-navy-950">{Number(sortie.montantEncaisse).toLocaleString('fr-FR')} FCFA</strong></p>
                  </div>
                  <a href={'/organisateur/sorties/' + sortie.sortieId + '/participants'} className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-campus-slate-200 px-4 text-sm font-semibold text-campus-navy-950 transition hover:border-campus-teal-500 hover:bg-campus-teal-50">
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
          <h2 id="recent-outings-title" className="text-xl font-semibold tracking-tight text-campus-navy-950">Sorties r&eacute;centes</h2>
          <a href="/organisateur/sorties" className="text-sm font-semibold text-campus-teal-700 hover:text-campus-navy-950">
            Toutes mes sorties <ArrowRight aria-hidden="true" className="ml-1 inline" size={16} />
          </a>
        </div>
        {recentes.length === 0 && !error ? (
          <div className="rounded-2xl border border-campus-slate-200 bg-white p-8 text-center">
            <p className="font-semibold">Vous n&#39;avez pas encore cr&eacute;&eacute; de sortie.</p>
            <a href="/organisateur/sorties/nouveau" className={primaryButton + ' mt-4'}><Plus size={16} /> Cr&eacute;er une sortie</a>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-campus-slate-200 bg-white">
            <div className="hidden grid-cols-[minmax(220px,1.5fr)_1fr_1fr_140px] gap-4 bg-slate-50 px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500 sm:grid">
              <span>Sortie acad&eacute;mique</span><span>Date</span><span>Lieu</span><span>Statut</span>
            </div>
            {recentes.map((sortie) => (
              <a href={'/organisateur/sorties/' + sortie.id + '/modifier'} key={sortie.id} className="grid gap-2 border-t border-campus-slate-200 px-5 py-4 transition hover:bg-campus-teal-50/40 sm:grid-cols-[minmax(220px,1.5fr)_1fr_1fr_140px] sm:items-center sm:gap-4">
                <span className="font-semibold">{sortie.titre}<small className="mt-1 block font-normal text-slate-500">{sortie.typeSortie}</small></span>
                <span className="flex items-center gap-2 text-sm text-slate-600"><CalendarDays aria-hidden="true" size={15} className="shrink-0 text-campus-teal-700" />{dateLabel(sortie.dateSortie)}</span>
                <span className="flex items-center gap-2 text-sm text-slate-600"><MapPin aria-hidden="true" size={15} className="shrink-0 text-campus-teal-700" />{sortie.lieu}</span>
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

  return <OrganizerLayout active="sorties"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-teal-700">Espace organisateur · ISGG</p><h1 className="mt-2 text-4xl font-semibold tracking-tight">Mes sorties</h1><p className="mt-3 text-slate-600">Consultez et gérez les sorties académiques que vous organisez.</p></div><a href="/organisateur/sorties/nouveau" className={primaryButton}><Plus size={17} /> Créer une sortie</a></div>
    <ErrorBanner message={error} />
    <div className="mt-7 grid gap-3 rounded-2xl border border-campus-slate-200 bg-white p-4 md:grid-cols-[minmax(220px,1fr)_220px]"><label className="relative"><span className="sr-only">Rechercher par titre ou lieu</span><Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" /><input value={search} onChange={(event) => setSearch(event.target.value)} className={`${inputClass} mt-0 pl-11`} placeholder="Rechercher par titre ou lieu…" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} className={`${inputClass} mt-0`} aria-label="Filtrer par statut"><option value="Toutes">Statut : Tous</option><option value="Brouillon">Brouillon</option><option value="Publiee">Publiée</option><option value="Complete">Complète</option><option value="Annulee">Annulée</option><option value="Terminee">Terminée</option></select></div>
    {filtered.length === 0 && !error ? (
      <div className="mt-6 rounded-2xl border border-campus-slate-200 bg-white p-9 text-center text-sm text-slate-600">
        {sorties.length ? 'Aucune sortie ne correspond à ces critères.' : 'Aucune sortie pour le moment. Créez votre première sortie.'}
      </div>
    ) : (
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {filtered.map((sortie) => <article key={sortie.id} className="overflow-hidden rounded-2xl border border-campus-slate-200 bg-white shadow-[0_8px_24px_rgba(16,38,63,0.04)]">
          {sortie.imageUrl && <img src={sortie.imageUrl} alt={`Illustration : ${sortie.titre}`} className="h-48 w-full object-cover" />}
          <div className="flex items-start justify-between gap-4 border-b border-campus-slate-200 bg-linear-to-r from-campus-navy-950 to-campus-navy-900 px-5 py-5 text-white">
            <div><p className="text-xs font-semibold uppercase tracking-widest text-campus-teal-300">{sortie.typeSortie}</p><h2 className="mt-2 text-xl font-semibold leading-snug">{sortie.titre}</h2></div>
            <StatusBadge status={sortie.statut} />
          </div>
          <div className="p-5">
            <p className="flex items-center gap-2 text-sm text-slate-600"><CalendarDays size={16} className="text-campus-teal-700" />{dateLabel(sortie.dateSortie)} <span className="mx-1">·</span><MapPin size={16} className="text-campus-teal-700" />{sortie.lieu}</p>
            <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-600">{sortie.description}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm"><div><span className="text-xs text-slate-500">Places</span><p className="mt-1 font-semibold">{sortie.nombrePlaces}</p></div><div><span className="text-xs text-slate-500">Frais</span><p className="mt-1 font-semibold">{sortie.prix === 0 ? 'Gratuit' : `${Number(sortie.prix).toLocaleString('fr-FR')} FCFA`}</p></div></div>
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-campus-slate-200 pt-4">
              <a href={`/organisateur/sorties/${sortie.id}/modifier`} className={secondaryButton}><Pencil size={15} /> Modifier</a>
              <a href={`/organisateur/sorties/${sortie.id}/participants`} className={secondaryButton}><Users size={15} /> Participants</a>
              {sortie.statut === 'Brouillon' && <button type="button" disabled={busyId === sortie.id} onClick={() => action(sortie.id, 'publier')} className={primaryButton}><Send size={15} /> Publier</button>}
              {['Brouillon', 'Publiee', 'Complete'].includes(sortie.statut) && <button type="button" disabled={busyId === sortie.id} onClick={() => askConfirmation(sortie, 'annuler')} className={dangerButton}><Ban size={15} /> Annuler</button>}
              {['Brouillon', 'Annulee'].includes(sortie.statut) && <button type="button" disabled={busyId === sortie.id} onClick={() => askConfirmation(sortie, 'supprimer')} className={`${dangerButton} ml-auto`}><Trash2 size={15} /> Supprimer</button>}
            </div>
          </div>
        </article>)}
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
  return <OrganizerLayout active="sorties">
    <a href="/organisateur/sorties" className="inline-flex items-center gap-2 text-sm font-semibold text-campus-teal-700"><ArrowLeft size={16} /> Mes sorties</a>
    <div className="mt-4"><p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-teal-700">Espace organisateur · Sorties</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Participants</h1><p className="mt-2 text-slate-600">Consultez les étudiants inscrits à cette sortie et filtrez la liste par filière.</p></div>
    <ErrorBanner message={error} />
    {loading ? <p className="py-16 text-center text-sm text-slate-500">Chargement des participants…</p> : <>
      <div className="mt-7 grid gap-4 rounded-2xl border border-campus-slate-200 bg-white p-4 sm:grid-cols-2 sm:items-end">
        <label className="block text-sm font-semibold">Sortie<select value={String(sortie?.id ?? '')} onChange={(event) => window.location.assign(`/organisateur/sorties/${event.target.value}/participants`)} className={inputClass}><option value="" disabled>Choisir une sortie</option>{sorties.map((item) => <option key={item.id} value={item.id}>{item.titre}</option>)}</select></label>
        <label className="block text-sm font-semibold">Filière<select value={filiereFiltre} onChange={(event) => setFiliereFiltre(event.target.value)} className={inputClass}><option value="">Toutes les filières</option>{filieres.map((filiere) => <option key={filiere} value={filiere}>{filiere}</option>)}</select></label>
      </div>
      {participantsFiltres.length === 0 ? <div className="mt-7 rounded-2xl border border-campus-slate-200 bg-white p-8 text-center"><p className="font-semibold">Aucun participant pour cette sélection.</p><p className="mt-2 text-sm text-slate-600">Les participants apparaîtront après confirmation du paiement.</p></div> : <div className="mt-7 overflow-hidden rounded-2xl border border-campus-slate-200 bg-white"><div className="hidden grid-cols-[minmax(180px,1.3fr)_minmax(150px,1fr)_minmax(100px,0.7fr)] gap-4 bg-slate-50 px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500 md:grid"><span>Étudiant</span><span>Matricule</span><span>Filière et niveau</span></div>{participantsFiltres.map((participant) => <article key={participant.reservationId} className="grid gap-2 border-t border-campus-slate-200 px-5 py-4 md:grid-cols-[minmax(180px,1.3fr)_minmax(150px,1fr)_minmax(100px,0.7fr)] md:items-center md:gap-4"><p className="font-semibold">{participant.prenom} {participant.nom}</p><p className="text-sm text-slate-600">{participant.matricule}</p><p className="text-sm text-slate-600">{participant.filiere} · {participant.niveau}</p></article>)}</div>}
    </>}
  </OrganizerLayout>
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

  return <OrganizerLayout active="tickets">
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-teal-700">Espace organisateur &middot; Tickets</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Tickets des sorties</h1>
      <p className="mt-2 text-slate-600">Consultez les participants avec un ticket et t&eacute;l&eacute;chargez leur liste.</p>
    </div>
    <ErrorBanner message={error} />

    <section className="mt-7 rounded-3xl border border-campus-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-end">
        <label className="block text-sm font-semibold text-campus-navy-950">S&eacute;lectionner une sortie
          <select value={sortieId} onChange={(event) => { setSortieId(event.target.value); setFiliereFiltre(''); setTickets([]); setLoading(Boolean(event.target.value)) }} className={`${inputClass} min-h-14 text-base`}>
            <option value="">Choisir une sortie &agrave; consulter</option>
            {sorties.map((item) => <option key={item.id} value={item.id}>{item.titre}</option>)}
          </select>
          <span className="mt-2 block text-xs font-normal text-slate-500">Changez cette s&eacute;lection pour consulter une autre sortie.</span>
        </label>
        <div className="rounded-2xl bg-campus-navy-950 px-5 py-4 text-white">
          <p className="text-xs font-semibold uppercase tracking-wider text-campus-teal-300">Prix de la sortie</p>
          <p className="mt-1 text-2xl font-bold">{prixSortie}</p>
        </div>
      </div>

      {sortieSelectionnee && <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-campus-slate-200 pt-4 text-sm text-slate-600">
        <span className="font-semibold text-campus-navy-950">{sortieSelectionnee.titre}</span>
        <span className="inline-flex items-center gap-2"><CalendarDays size={15} className="text-campus-teal-700" />{dateLabel(sortieSelectionnee.dateSortie)}</span>
        <span className="inline-flex items-center gap-2"><MapPin size={15} className="text-campus-teal-700" />{sortieSelectionnee.lieu}</span>
      </div>}

      <div className="mt-5 grid gap-4 border-t border-campus-slate-200 pt-5 sm:grid-cols-[minmax(180px,260px)_1fr] sm:items-end">
        <label className="block text-sm font-semibold text-campus-navy-950">Filtrer par fili&egrave;re
          <select value={filiereFiltre} onChange={(event) => setFiliereFiltre(event.target.value)} className={inputClass}>
            <option value="">Toutes les fili&egrave;res</option>
            {filieres.map((filiere) => <option key={filiere} value={filiere}>{filiere}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600"><span className="font-bold text-campus-navy-950">{ticketsFiltres.length}</span> ticket{ticketsFiltres.length === 1 ? '' : 's'} dans cette s&eacute;lection</p>
          {sortieId && <a href={urlPdf} className={`${primaryButton} min-h-12`}><Download size={17} /> T&eacute;l&eacute;charger la liste PDF</a>}
        </div>
      </div>
    </section>

    {loading ? <p className="py-16 text-center text-sm text-slate-500">Chargement des tickets&hellip;</p> : !sortieId ? <div className="mt-7 rounded-2xl border border-campus-slate-200 bg-white p-8 text-center"><p className="font-semibold">Aucune sortie disponible.</p></div> : ticketsFiltres.length === 0 ? <div className="mt-7 rounded-2xl border border-campus-slate-200 bg-white p-10 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-campus-teal-50 text-campus-teal-700"><Users size={22} /></div><p className="mt-4 font-semibold">Aucun ticket pour cette s&eacute;lection.</p><p className="mt-2 text-sm text-slate-600">Les participants appara&icirc;tront ici apr&egrave;s confirmation de leur paiement.</p></div> : <div className="mt-6 overflow-hidden rounded-2xl border border-campus-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-campus-slate-200 bg-slate-50 px-5 py-4"><h2 className="font-semibold text-campus-navy-950">Participants avec ticket</h2><span className="rounded-full bg-campus-teal-50 px-3 py-1 text-xs font-bold text-campus-teal-800">{ticketsFiltres.length} confirm&eacute;{ticketsFiltres.length === 1 ? '' : 's'}</span></div>
      <div className="hidden grid-cols-[minmax(190px,1.1fr)_minmax(160px,1fr)_minmax(130px,0.8fr)] gap-4 bg-slate-50 px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500 md:grid"><span>N&deg; ticket</span><span>&Eacute;tudiant &middot; matricule</span><span>Fili&egrave;re &middot; niveau</span></div>
      {ticketsFiltres.map((ticket) => <article key={ticket.id} className="grid gap-3 border-t border-campus-slate-200 px-5 py-4 md:grid-cols-[minmax(190px,1.1fr)_minmax(160px,1fr)_minmax(130px,0.8fr)] md:items-center"><div><span className="inline-flex rounded-lg border border-campus-teal-200 bg-campus-teal-50 px-3 py-2 font-mono text-sm font-bold tracking-[0.1em] text-campus-teal-900">{formatTicketNumber(ticket.numero)}</span></div><p className="font-semibold text-campus-navy-950">{ticket.prenom} {ticket.nom}<span className="mt-1 block text-xs font-normal text-slate-500">{ticket.matricule}</span></p><p className="text-sm text-slate-600">{ticket.filiere} &middot; {ticket.niveau}</p></article>)}
    </div>}
  </OrganizerLayout>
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

  return <OrganizerLayout active="sorties">{loading ? <p className="py-20 text-center text-sm text-slate-500">Chargement de la sortie…</p> : <><a href="/organisateur/sorties" className="inline-flex items-center gap-2 text-sm font-semibold text-campus-teal-700"><ArrowLeft size={16} /> Mes sorties</a><div className="mx-auto mt-4 max-w-4xl"><p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-teal-700">Espace organisateur · ISGG</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{editing ? 'Modifier une sortie' : 'Créer une sortie'}</h1><p className="mt-2 text-sm text-slate-600">Renseignez les informations utiles aux étudiants.</p><ErrorBanner message={error} />
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-campus-slate-200 bg-white p-5 shadow-sm sm:p-8"><FormErrorSummary errors={fieldErrors} /><FormSection title="Informations générales"><div className="grid gap-5 sm:grid-cols-2"><Field label="Titre de la sortie"><input required maxLength="150" name="titre" value={form.titre} onChange={change} className={inputClass} placeholder="Ex. Visite du Port autonome de Cotonou" /></Field><Field label="Type de sortie"><select required name="typeSortie" value={form.typeSortie} onChange={change} className={inputClass}><option value="">Choisir un type</option><option>Visite académique</option><option>Voyage d’étude</option><option>Conférence</option><option>Excursion</option><option>Autre</option></select></Field><Field label="Lieu de la sortie" className="sm:col-span-2"><input required maxLength="200" name="lieu" value={form.lieu} onChange={change} className={inputClass} placeholder="Ex. Port autonome de Cotonou, Bénin" /></Field><Field label="Description détaillée" className="sm:col-span-2"><textarea required name="description" value={form.description} onChange={change} rows="5" className={`${inputClass} py-3`} placeholder="Objectifs pédagogiques, programme et consignes utiles aux étudiants…" /></Field></div></FormSection>
      <FormSection title="Image de la sortie"><div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(220px,0.8fr)] sm:items-start"><Field label="Ajouter une image (JPG, PNG ou WebP, 5 Mo maximum)"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0] ?? null; chooseImage(file); if (file) setImageRemoved(false) }} className={`${inputClass} bg-white file:mr-4 file:rounded-full file:border-0 file:bg-campus-teal-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-campus-teal-700`} /><span className="mt-2 block text-xs text-slate-500">L’image apparaîtra sur la fiche publique de la sortie.</span></Field>{(imagePreview || (!imageRemoved && imageUrl)) && <div className="relative overflow-hidden rounded-2xl border border-campus-slate-200"><img src={imagePreview || imageUrl} alt="Aperçu de l’image de la sortie" className="h-48 w-full object-cover" /><button type="button" onClick={() => { chooseImage(null); setImageRemoved(true); setImageUrl(null) }} className="absolute right-3 top-3 rounded-full bg-white px-3 py-2 text-xs font-semibold text-red-700 shadow">Retirer l’image</button></div>}</div></FormSection>
      <FormSection title="Date et organisation"><div className="grid gap-5 sm:grid-cols-2"><Field label="Date de départ"><input required type="date" name="dateSortie" value={form.dateSortie} onChange={change} className={inputClass} /></Field><Field label="Heure de départ"><input required type="time" name="heureDebut" value={form.heureDebut} onChange={change} className={inputClass} /></Field><Field label="Date de retour"><input type="date" name="dateRetour" value={form.dateRetour} onChange={change} className={inputClass} /></Field><Field label="Heure de retour"><input type="time" name="heureFin" value={form.heureFin} onChange={change} className={inputClass} /></Field><Field label="Date limite de réservation"><input required type="date" name="dateLimiteReservation" value={form.dateLimiteReservation} onChange={change} className={inputClass} /></Field></div></FormSection>
      <FormSection title="Participants"><div className="grid gap-5 sm:grid-cols-2"><Field label="Nombre total de places"><input required type="number" min="1" max="100000" name="nombrePlaces" value={form.nombrePlaces} onChange={change} className={inputClass} placeholder="Ex. 40" /></Field><Field label="Public concerné"><input required maxLength="150" name="publicConcerne" value={form.publicConcerne} onChange={change} className={inputClass} placeholder="Ex. GI, GC et GE · niveaux 1 à 3" /></Field></div></FormSection>
      <FormSection title="Tarif et paiement"><div className="space-y-4">
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-campus-slate-200 bg-slate-50 p-4 transition hover:border-campus-teal-500 hover:bg-campus-teal-50/40">
          <input type="checkbox" checked={Number(form.prix) === 0} onChange={(event) => setForm((current) => ({ ...current, prix: event.target.checked ? '0' : current.prix === '0' ? '1000' : current.prix }))} className="mt-1 size-5 accent-campus-teal-600" />
          <span><strong className="block text-sm">Sortie gratuite</strong><span className="mt-1 block text-sm font-normal text-slate-600">Les étudiants pourront réserver sans paiement.</span></span>
        </label>
        {Number(form.prix) === 0 ? <input type="hidden" name="prix" value="0" /> : <Field label="Frais de participation (FCFA)"><input required type="number" min="1" max="10000000" step="1" name="prix" value={form.prix} onChange={change} className={inputClass} /><span className="mt-2 block text-xs text-slate-500">Saisissez le montant demandé à chaque participant.</span></Field>}
      </div></FormSection>
      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-campus-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between"><a href="/organisateur/sorties" className="px-2 py-2 text-center text-sm font-semibold text-slate-600">Annuler</a><div className="flex flex-col gap-3 sm:flex-row"><button disabled={busy} type="submit" value="draft" className={secondaryButton}>{busy ? 'Enregistrement…' : 'Enregistrer en brouillon'}</button>{(!editing || sortie?.statut === 'Brouillon') && <button disabled={busy} type="submit" value="publish" className={primaryButton}>{busy ? 'Publication…' : 'Publier la sortie'} <ArrowRight size={16} /></button>}</div></div>
    </form></div></>}</OrganizerLayout>
}

function FormSection({ title, children }) {
  return <section className="border-b border-campus-slate-200 py-6 first:pt-0 last:border-0"><h2 className="mb-5 text-lg font-semibold">{title}</h2>{children}</section>
}

function Field({ label, className = '', children }) {
  return <label className={`block text-sm font-semibold text-campus-navy-950 ${className}`}>{label}{children}</label>
}
