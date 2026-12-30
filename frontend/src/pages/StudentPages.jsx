import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Clock3, CreditCard, Download, Eye, EyeOff, MapPin, Search, TicketCheck, Users } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import StudentNavbar from '@/components/navigation/StudentNavbar.jsx'
import StudentFooter from '@/components/navigation/StudentFooter.jsx'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import ConfirmDialog from '@/components/common/ConfirmDialog.jsx'
import FormErrorSummary from '@/components/common/FormErrorSummary.jsx'
import { api } from '@/lib/api.js'
import { formatTicketAmount, formatTicketNumber } from '@/lib/ticketFormat.js'
import {
  feedbackMessages,
  fieldErrorsFor,
  messageForError,
  notifyAfterNavigation,
  notifyError,
  notifyErrorMessage,
  notifySuccess,
  notifyWarning,
} from '@/lib/feedback.js'
import authImage from '../../../maquette/public/acceuilp.png'

const fieldClass = 'mt-2 min-h-12 w-full rounded-xl border border-campus-slate-200 bg-slate-50 px-4 text-sm text-campus-navy-950 outline-none transition focus:border-campus-teal-500 focus:ring-4 focus:ring-campus-teal-500/15'
const buttonClass = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-6 text-sm font-semibold text-campus-navy-950 transition hover:-translate-y-0.5 hover:bg-campus-teal-300 disabled:cursor-wait disabled:opacity-60'
const secondaryButton = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-campus-slate-200 bg-white px-6 text-sm font-semibold text-campus-navy-950 transition hover:border-campus-teal-500 hover:bg-campus-teal-50'

function formatDate(value) {
  return format(parseISO(value), 'd MMMM yyyy', { locale: fr })
}

function AuthFrame({ children, title, subtitle, titleClass = '' }) {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      <aside className="relative hidden min-h-screen overflow-hidden bg-campus-navy-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <img src={authImage} alt="Étudiants de l’ISGG réunis avant une sortie académique" className="absolute inset-0 size-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-linear-to-t from-campus-navy-950 via-campus-navy-950/55 to-campus-navy-950/45" />
        <div className="relative"><CampusGoBrand /></div>
        <div className="relative max-w-xl pb-4">
          <p className="text-4xl font-semibold leading-tight tracking-tight">Votre prochaine expérience <span className="text-campus-teal-500">commence ici.</span></p>
          <p className="mt-5 max-w-lg leading-7 text-slate-200">Retrouvez les sorties académiques, vos réservations et les expériences du campus.</p>
          <p className="mt-8 border-t border-white/20 pt-5 text-xs font-semibold uppercase tracking-widest text-campus-teal-300">ISGG · Institut Supérieur de Génie Civil et de Gestion</p>
        </div>
      </aside>
      <main className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14">
        <a href="/" className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-full border border-campus-slate-200 bg-white px-4 text-sm font-semibold text-campus-navy-950 shadow-sm"><ArrowLeft size={16} /> Retour à l’accueil</a>
        <div className="mx-auto my-auto w-full max-w-xl py-10">
          <div className="mb-7 lg:hidden"><CampusGoBrand /></div>
          <section className="rounded-3xl border border-campus-slate-200 bg-white p-6 shadow-[0_18px_50px_rgba(16,38,63,0.07)] sm:p-9">
            <h1 className={`text-3xl font-semibold tracking-tight text-campus-navy-950 ${titleClass}`}>{title}</h1>
            {subtitle && <p className="mt-2 text-sm leading-6 text-slate-600">{subtitle}</p>}
            {children}
          </section>
        </div>
      </main>
    </div>
  )
}

function ErrorMessage({ children }) {
  if (!children) return null
  return <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{children}</p>
}

export function LoginPage() {
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setError('')
    setFieldErrors({})
    setBusy(true)
    const data = new FormData(event.currentTarget)
    try {
      await api.post('/auth/connexion', {
        identifiant: data.get('identifiant'),
        motDePasse: data.get('motDePasse'),
      })
      const utilisateur = await api.get('/auth/moi')
      const retour = new URLSearchParams(window.location.search).get('retour')
      notifyAfterNavigation('success', feedbackMessages.loginSuccess)
      window.location.assign(retour?.startsWith('/') && !retour.startsWith('//') ? retour : utilisateur.role === 'Organisateur' ? '/organisateur' : '/reservations')
    } catch (cause) {
      const errors = fieldErrorsFor(cause)
      setFieldErrors(errors)
      setError(Object.keys(errors).length ? '' : messageForError(cause, feedbackMessages.loginFailed, 'login'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AuthFrame title="Connexion" subtitle="Connectez-vous pour retrouver vos sorties et réservations." titleClass="text-center">
      <form onSubmit={submit} onChange={() => { setFieldErrors({}); setError('') }} className="mx-auto mt-7 w-full max-w-md space-y-5">
        <FormErrorSummary errors={fieldErrors} />
        <label className="block text-sm font-semibold">Adresse e-mail ou matricule<input required name="identifiant" autoComplete="username" className={fieldClass} placeholder="exemple@gmail.com" /></label>
        <label className="block text-sm font-semibold">Mot de passe<span className="relative block"><input required name="motDePasse" type={showPassword ? 'text' : 'password'} autoComplete="current-password" className={fieldClass + ' pr-12'} placeholder="Entrez votre mot de passe" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed={showPassword} className="absolute inset-y-2 right-2 grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-campus-teal-50 hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
        <ErrorMessage>{error}</ErrorMessage>
        <button disabled={busy} className={`${buttonClass} w-full`}>{busy ? 'Connexion…' : 'Se connecter'} <ArrowRight size={17} /></button>
      </form>
      <p className="mt-6 border-t border-campus-slate-200 pt-5 text-center text-sm text-slate-600">Pas encore de compte ? <a href="/inscription" className="font-semibold text-campus-teal-700 underline underline-offset-4">Créer un compte étudiant</a></p>
    </AuthFrame>
  )
}

export function SignupPage() {
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [catalogue, setCatalogue] = useState({ filieres: [], niveaux: [] })
  const [catalogueCharge, setCatalogueCharge] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)

  useEffect(() => {
    let actif = true
    api.get('/etudiants/options-inscription')
      .then((options) => {
        if (!actif) return
        setCatalogue(options)
        setCatalogueCharge(true)
      })
      .catch((cause) => {
        if (!actif) return
        setError(messageForError(cause))
        setCatalogueCharge(true)
      })
    return () => { actif = false }
  }, [])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setFieldErrors({})
    const data = new FormData(event.currentTarget)
    if (data.get('motDePasse') !== data.get('confirmation')) {
      setFieldErrors({ confirmation: [feedbackMessages.passwordMismatch] })
      return
    }
    setBusy(true)
    try {
      await api.post('/etudiants/inscription', {
        nom: data.get('nom'), prenom: data.get('prenom'), matricule: data.get('matricule'),
        email: data.get('email'), filiere: data.get('filiere'), niveau: data.get('niveau'),
        motDePasse: data.get('motDePasse'),
      })
      notifyAfterNavigation('success', feedbackMessages.registrationSuccess)
      window.location.assign('/connexion')
    } catch (cause) {
      const errors = fieldErrorsFor(cause)
      setFieldErrors(errors)
      setError(Object.keys(errors).length ? '' : messageForError(cause))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AuthFrame title={"Cr\u00e9er un compte \u00e9tudiant"} titleClass="text-center">
      <form onSubmit={submit} onChange={() => { setFieldErrors({}); setError('') }} className="mx-auto mt-7 grid w-full max-w-md gap-x-4 gap-y-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><FormErrorSummary errors={fieldErrors} /></div>
        <label className="text-sm font-semibold">Nom<input required maxLength="100" name="nom" className={fieldClass} /></label>
        <label className="text-sm font-semibold">Prénom<input required maxLength="100" name="prenom" className={fieldClass} /></label>
        <label className="text-sm font-semibold sm:col-span-2">Matricule<input required maxLength="50" name="matricule" className={fieldClass} placeholder="Ex. ISGG-2026-0418" /></label>
        <label className="text-sm font-semibold sm:col-span-2">Adresse e-mail<input required type="email" maxLength="150" name="email" className={fieldClass} placeholder="exemple@gmail.com" /></label>
        <label className="text-sm font-semibold">Fili&#232;re<select required name="filiere" defaultValue="" className={fieldClass}><option value="" disabled>{catalogueCharge ? 'Choisir' : 'Chargement…'}</option>{catalogue.filieres.map((filiere) => <option key={filiere} value={filiere}>{filiere}</option>)}</select></label>
        <label className="text-sm font-semibold">Niveau<select required name="niveau" defaultValue="" className={fieldClass}><option value="" disabled>{catalogueCharge ? 'Choisir' : 'Chargement…'}</option>{catalogue.niveaux.map((niveau) => <option key={niveau} value={niveau}>{niveau}</option>)}</select></label>
        <label className="text-sm font-semibold sm:col-span-2">Mot de passe<span className="relative block"><input required minLength="8" maxLength="128" type={showPassword ? 'text' : 'password'} name="motDePasse" autoComplete="new-password" className={fieldClass + ' pr-12'} /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed={showPassword} className="absolute inset-y-2 right-2 grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-campus-teal-50 hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
        <label className="text-sm font-semibold sm:col-span-2">Confirmer le mot de passe<span className="relative block"><input required minLength="8" maxLength="128" type={showConfirmation ? 'text' : 'password'} name="confirmation" autoComplete="new-password" className={fieldClass + ' pr-12'} /><button type="button" onClick={() => setShowConfirmation((visible) => !visible)} aria-label={showConfirmation ? 'Masquer la confirmation du mot de passe' : 'Afficher la confirmation du mot de passe'} aria-pressed={showConfirmation} className="absolute inset-y-2 right-2 grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-campus-teal-50 hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700">{showConfirmation ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
        <ErrorMessage>{error}</ErrorMessage>
        <button disabled={busy || !catalogueCharge || catalogue.filieres.length === 0 || catalogue.niveaux.length === 0} className={`${buttonClass} w-full sm:col-span-2`}>{busy ? 'Création…' : 'Créer mon compte'} <ArrowRight size={17} /></button>
      </form>
      <p className="mt-6 border-t border-campus-slate-200 pt-5 text-center text-sm text-slate-600">Vous avez déjà un compte ? <a href="/connexion" className="font-semibold text-campus-teal-700 underline underline-offset-4">Se connecter</a></p>
    </AuthFrame>
  )
}

function StudentLayout({ children }) {
  return <div className="min-h-screen bg-slate-50"><StudentNavbar /><main className="mx-auto min-h-[65vh] w-full max-w-7xl px-5 py-12 sm:px-8 lg:px-12">{children}</main><StudentFooter /></div>
}

export function OutingsPage() {
  const [sorties, setSorties] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [recherche, setRecherche] = useState('')
  const [type, setType] = useState('')
  const [tarif, setTarif] = useState('tous')

  useEffect(() => {
    api.get('/sorties')
      .then(setSorties)
      .catch((cause) => setError(cause.message))
      .finally(() => setLoading(false))
  }, [])

  const typesDisponibles = [...new Set(sorties.map((sortie) => sortie.typeSortie).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'fr'))

  const sortiesFiltrees = useMemo(() => {
    const needle = recherche.trim().toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const resultats = sorties.filter((sortie) => {
      const texte = [sortie.titre, sortie.description, sortie.lieu, sortie.typeSortie, sortie.publicConcerne]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('fr')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
      return (!needle || texte.includes(needle))
        && (!type || sortie.typeSortie === type)
        && (tarif === 'tous' || (tarif === 'gratuit' ? Number(sortie.prix) === 0 : Number(sortie.prix) > 0))
    })

    return resultats
  }, [sorties, recherche, type, tarif])

  function reinitialiserFiltres() {
    setRecherche('')
    setType('')
    setTarif('tous')
  }

  const filtresActifs = Boolean(recherche || type || tarif !== 'tous')
  const resultatLabel = sortiesFiltrees.length + ' sortie' + (sortiesFiltrees.length === 1 ? '' : 's') + ' trouvée' + (sortiesFiltrees.length === 1 ? '' : 's')

  return <StudentLayout>
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-teal-700">Agenda académique</p>
    <h1 className="mt-2 text-4xl font-semibold tracking-tight">Découvrir les sorties</h1>
    <p className="mt-3 max-w-2xl text-slate-600">Recherchez une sortie par nom, lieu ou description, puis affinez les résultats selon vos critères.</p>

    {error && <ErrorMessage>{error}</ErrorMessage>}

    <section aria-label="Recherche et filtres des sorties" className="mt-8 rounded-2xl border border-campus-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm font-semibold md:col-span-2">
          Rechercher
          <span className="relative block">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input type="search" value={recherche} onChange={(event) => setRecherche(event.target.value)} className={fieldClass + ' pl-11'} placeholder="Titre, lieu, description, public concerné…" />
          </span>
        </label>
        <label className="text-sm font-semibold">
          Type de sortie
          <select value={type} onChange={(event) => setType(event.target.value)} className={fieldClass}>
            <option value="">Tous les types</option>
            {typesDisponibles.map((typeSortie) => <option key={typeSortie} value={typeSortie}>{typeSortie}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Tarif
          <select value={tarif} onChange={(event) => setTarif(event.target.value)} className={fieldClass}>
            <option value="tous">Tous les tarifs</option>
            <option value="payant">Payantes</option>
            <option value="gratuit">Gratuites</option>
          </select>
        </label>
        <div className="flex items-end md:col-span-2">
          <button type="button" onClick={reinitialiserFiltres} disabled={!filtresActifs} className={secondaryButton + ' w-full disabled:cursor-not-allowed disabled:opacity-50'}>
            Réinitialiser les filtres
          </button>
        </div>
      </div>
    </section>

    <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">{loading ? 'Recherche des sorties…' : resultatLabel}</h2>
      {filtresActifs && <button type="button" onClick={reinitialiserFiltres} className="text-sm font-semibold text-campus-teal-700 underline underline-offset-4">Effacer les critères</button>}
    </div>

    {!loading && !error && sortiesFiltrees.length === 0 && <div className="mt-5 rounded-2xl border border-campus-slate-200 bg-white p-8 text-center">
      <p className="text-lg font-semibold">{sorties.length === 0 ? 'Aucune sortie publiée pour le moment.' : 'Aucune sortie ne correspond à ces critères.'}</p>
      {sorties.length > 0 && <button type="button" onClick={reinitialiserFiltres} className={secondaryButton + ' mt-5'}>Afficher toutes les sorties</button>}
    </div>}

    <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{sortiesFiltrees.map((sortie) => <article key={sortie.id} className="flex flex-col overflow-hidden rounded-2xl border border-campus-slate-200 bg-white shadow-sm">
      {sortie.imageUrl && <img src={sortie.imageUrl} alt={'Illustration : ' + sortie.titre} className="h-48 w-full object-cover" />}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-3"><span className="rounded-full bg-campus-teal-50 px-3 py-1 text-xs font-semibold text-campus-teal-700">{sortie.typeSortie}</span><span className="text-xs font-medium text-slate-500">{sortie.placesDisponibles} place(s)</span></div>
        <h2 className="mt-5 text-xl font-semibold leading-snug">{sortie.titre}</h2>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{sortie.description}</p>
        <div className="mt-5 space-y-2 text-sm text-slate-600"><p className="flex items-center gap-2"><CalendarDays size={16} className="text-campus-teal-700" />{formatDate(sortie.dateSortie)}</p><p className="flex items-center gap-2"><MapPin size={16} className="text-campus-teal-700" />{sortie.lieu}</p></div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5"><span className="text-sm font-semibold">{Number(sortie.prix).toLocaleString('fr-FR')} FCFA</span><a href={'/sorties/' + sortie.id} className={buttonClass + ' min-h-10 px-4'}>Voir le détail <ArrowRight size={16} /></a></div>
      </div>
    </article>)}</div>
  </StudentLayout>
}
export function OutingDetailPage({ id }) {
  const [sortie, setSortie] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [pendingReservationId, setPendingReservationId] = useState(null)
  useEffect(() => { api.get(`/sorties/${id}`).then(setSortie).catch((cause) => setError(cause.message)) }, [id])
  async function reserve() {
    setBusy(true)
    setError('')
    let paymentCheckoutRequested = false
    try {
      const reservation = await api.post('/reservations', { sortieId: Number(id) })
      if (reservation.statut === 'EnAttentePaiement') {
        paymentCheckoutRequested = true
        setPendingReservationId(reservation.id)
        const checkout = await api.post(`/paiements/reservations/${reservation.id}/checkout`)
        window.location.assign(checkout.checkoutUrl)
      } else {
        notifyAfterNavigation('success', feedbackMessages.reservationCreated)
        window.location.assign('/reservations')
      }
    } catch (cause) {
      if (cause.status === 401) window.location.assign(`/connexion?retour=/sorties/${id}`)
      else if (paymentCheckoutRequested) setError(messageForError(cause, undefined, 'payment'))
      else notifyError(cause)
    } finally { setBusy(false) }
  }
  return <StudentLayout><a href="/sorties" className="inline-flex items-center gap-2 text-sm font-semibold text-campus-teal-700"><ArrowLeft size={16} /> Toutes les sorties</a>{error && <ErrorMessage>{error}</ErrorMessage>}{pendingReservationId && error && <button type="button" disabled={busy} onClick={async () => { setBusy(true); setError(''); try { const checkout = await api.post(`/paiements/reservations/${pendingReservationId}/checkout`); window.location.assign(checkout.checkoutUrl) } catch (cause) { setError(cause.message) } finally { setBusy(false) } }} className={`${buttonClass} mt-3`}>Réessayer le paiement <ArrowRight size={16} /></button>}{sortie && <>{sortie.imageUrl && <img src={sortie.imageUrl} alt={`Illustration : ${sortie.titre}`} className="mt-5 h-64 w-full rounded-3xl object-cover sm:h-96" />}<div className="mt-5 rounded-3xl bg-campus-navy-950 px-6 py-12 text-white sm:px-10"><span className="rounded-full border border-white/40 px-3 py-1 text-xs font-semibold">{sortie.typeSortie}</span><h1 className="mt-5 max-w-4xl text-3xl font-semibold tracking-tight sm:text-5xl">{sortie.titre}</h1><p className="mt-4 flex items-center gap-2 text-slate-200"><MapPin size={17} />{sortie.lieu}</p></div><div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]"><section className="rounded-2xl border border-campus-slate-200 bg-white p-6 sm:p-8"><h2 className="text-xl font-semibold">Présentation de la sortie</h2><p className="mt-4 whitespace-pre-line leading-7 text-slate-600">{sortie.description}</p><h2 className="mt-8 text-xl font-semibold">Informations principales</h2><div className="mt-5 grid gap-5 sm:grid-cols-2"><Fact icon={<CalendarDays size={18} />} label="Date de départ" value={formatDate(sortie.dateSortie)} /><Fact icon={<Clock3 size={18} />} label="Heure de départ" value={sortie.heureDebut} /><Fact icon={<MapPin size={18} />} label="Lieu" value={sortie.lieu} /><Fact icon={<Users size={18} />} label="Public concerné" value={sortie.publicConcerne} /><Fact icon={<CalendarDays size={18} />} label="Date limite de réservation" value={formatDate(sortie.dateLimiteReservation)} /><Fact label="Frais" value={sortie.prix === 0 ? 'Gratuit' : Number(sortie.prix).toLocaleString('fr-FR') + ' FCFA'} /></div></section><aside className="h-fit rounded-2xl border border-campus-slate-200 bg-white p-6 shadow-sm"><p className="text-xs font-bold uppercase tracking-widest text-campus-teal-700">Places disponibles</p><p className="mt-2 text-2xl font-semibold">{sortie.placesDisponibles} sur {sortie.nombrePlaces}</p><div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-campus-teal-500" style={{ width: `${Math.max(0, Math.min(100, (sortie.reservationsConfirmees / sortie.nombrePlaces) * 100))}%` }} /></div><p className="mt-5 text-sm text-slate-600">Réservation jusqu’au {formatDate(sortie.dateLimiteReservation)}.</p>{sortie.prix > 0 && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-5 text-amber-900">Sandbox FedaPay utilise Momo Test. Pour simuler un paiement réussi, utilisez 64000001 ou 66000001 si un numéro est demandé. La réservation est confirmée uniquement après validation du paiement.</p>}<button disabled={busy || sortie.placesDisponibles < 1} onClick={reserve} className={`${buttonClass} mt-6 w-full`}>{busy ? 'Ouverture du paiement…' : sortie.prix > 0 ? 'Réserver et payer' : 'Réserver ma place'} <ArrowRight size={17} /></button></aside></div></>}</StudentLayout>
}

function Fact({ icon, label, value }) {
  return <div className="flex gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-campus-teal-50 text-campus-teal-700">{icon}</span><div><p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 font-semibold">{value}</p></div></div>
}

export function ReservationsPage() {
  const [reservations, setReservations] = useState([])
  const [error, setError] = useState('')
  const notice = ''
  const [paymentBusyId, setPaymentBusyId] = useState(null)
  const [reservationToCancel, setReservationToCancel] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  async function load() {
    try { setReservations(await api.get('/reservations/miennes')) }
    catch (cause) { if (cause.status === 401) window.location.assign('/connexion?retour=/reservations'); else setError(cause.message) }
  }
  useEffect(() => {
    api.get('/reservations/miennes')
      .then(setReservations)
      .catch((cause) => {
        if (cause.status === 401) window.location.assign('/connexion?retour=/reservations')
        else setError(cause.message)
      })
  }, [])
  async function cancel(id) {
    setError('')
    setCancelling(true)
    try {
      await api.post(`/reservations/${id}/annuler`)
      setReservationToCancel(null)
      notifySuccess(feedbackMessages.reservationCancelled)
      await load()
    } catch (cause) {
      setReservationToCancel(null)
      notifyError(cause, undefined, 'paymentCancellation')
    } finally {
      setCancelling(false)
    }
  }
  async function payer(reservationId) {
    setPaymentBusyId(reservationId)
    setError('')
    try {
      const checkout = await api.post(`/paiements/reservations/${reservationId}/checkout`)
      window.location.assign(checkout.checkoutUrl)
    } catch (cause) {
      notifyError(cause, undefined, 'payment')
      setPaymentBusyId(null)
    }
  }
  return <StudentLayout><p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-teal-700">Espace étudiant · ISGG</p><h1 className="mt-2 text-4xl font-semibold tracking-tight">Mes réservations</h1><p className="mt-3 text-slate-600">Retrouvez vos prochaines expériences académiques et gérez vos inscriptions.</p>{notice && <p role="status" className="mt-6 rounded-xl bg-campus-teal-50 p-4 text-sm font-medium text-campus-teal-700">{notice}</p>}{error && <ErrorMessage>{error}</ErrorMessage>}{reservations.length === 0 && !error && <div className="mt-8 rounded-2xl border border-campus-slate-200 bg-white p-8 text-center"><p className="text-lg font-semibold">Aucune réservation pour le moment</p><p className="mt-2 text-sm text-slate-600">Parcourez les sorties du campus pour trouver votre prochaine expérience.</p><a href="/sorties" className={`${buttonClass} mt-5`}>Découvrir les sorties <ArrowRight size={16} /></a></div>}<div className="mt-8 space-y-4">
      {reservations.map((reservation) => (
        <article key={reservation.id} className="rounded-2xl border border-campus-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-start gap-4 sm:gap-6">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <StatusBadge status={reservation.statut} />
                <span className="text-[11px] font-semibold tracking-wide text-slate-500 sm:text-xs">CODE : {reservation.codeReservation}</span>
              </div>
              <h2 className="mt-3 text-lg font-semibold leading-snug sm:text-xl">{reservation.sortieTitre}</h2>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                <span className="flex items-center gap-2"><CalendarDays size={16} className="shrink-0 text-campus-teal-700" />{formatDate(reservation.dateSortie)}</span>
                <span className="flex items-center gap-2"><MapPin size={16} className="shrink-0 text-campus-teal-700" />{reservation.lieu}</span>
                {reservation.statut === 'EnAttentePaiement' && <span className="block font-medium text-amber-800">Montant &#224; r&#233;gler : {Number(reservation.prix).toLocaleString('fr-FR')} FCFA</span>}
              </div>
            </div>
            {reservation.sortieImageUrl && <img src={reservation.sortieImageUrl} alt={'Illustration de la sortie : ' + reservation.sortieTitre} loading="lazy" className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-28 sm:w-36" />}
          </div>
          <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-campus-slate-200 pt-4 sm:gap-3">
            <a href={'/sorties/' + reservation.sortieId} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-campus-teal-500 px-4 text-sm font-semibold text-campus-navy-950">Voir les d&#233;tails <ArrowRight size={15} /></a>
            {reservation.statut === 'EnAttentePaiement' && <button disabled={paymentBusyId === reservation.id} onClick={() => payer(reservation.id)} className={buttonClass + ' min-h-10 px-4'}>{paymentBusyId === reservation.id ? 'Ouverture?' : 'Payer maintenant'} <ArrowRight size={15} /></button>}
            {reservation.statut !== 'Annulee' && (reservation.statut !== 'Confirmee' || reservation.prix === 0) && <button onClick={() => setReservationToCancel(reservation)} className="min-h-10 rounded-full border border-campus-slate-200 px-4 text-sm font-semibold">Annuler</button>}
          </div>
        </article>
      ))}
    </div>
    <ConfirmDialog
      open={Boolean(reservationToCancel)}
      title={feedbackMessages.confirmCancelReservationTitle}
      description={feedbackMessages.confirmCancelReservation}
      confirmLabel="Annuler la réservation"
      danger
      busy={cancelling}
      onCancel={() => setReservationToCancel(null)}
      onConfirm={() => reservationToCancel && cancel(reservationToCancel.id)}
    />
  </StudentLayout>
}

export function PaiementsPage() {
  const [paiements, setPaiements] = useState([])
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    api.get('/paiements/miennes')
      .then(setPaiements)
      .catch((cause) => {
        if (cause.status === 401) window.location.assign('/connexion?retour=/paiements')
        else setError(cause.message)
      })
  }, [])

  async function payer(paiement) {
    setBusyId(paiement.id)
    setError('')
    try {
      const checkout = await api.post(`/paiements/reservations/${paiement.reservationId}/checkout`)
      window.location.assign(checkout.checkoutUrl)
    } catch (cause) {
      notifyError(cause, undefined, 'payment')
      setBusyId(null)
    }
  }

  const statutLabel = { EnAttente: 'En attente', Reussi: 'Payé', Echoue: 'Échoué', Annule: 'Annulé' }
  const statutClass = {
    EnAttente: 'bg-amber-50 text-amber-800',
    Reussi: 'bg-emerald-50 text-emerald-700',
    Echoue: 'bg-red-50 text-red-700',
    Annule: 'bg-slate-100 text-slate-600',
  }

  return <StudentLayout><p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-teal-700">Espace étudiant · ISGG</p><h1 className="mt-2 text-4xl font-semibold tracking-tight">Mes paiements</h1><p className="mt-3 text-slate-600">Consultez les paiements liés à vos réservations et reprenez un paiement en attente.</p>{error && <ErrorMessage>{error}</ErrorMessage>}{paiements.length === 0 && !error && <div className="mt-8 rounded-2xl border border-campus-slate-200 bg-white p-8 text-center"><CreditCard className="mx-auto text-campus-teal-700" size={28} /><p className="mt-3 text-lg font-semibold">Aucun paiement pour le moment</p><p className="mt-2 text-sm text-slate-600">Les paiements de vos réservations apparaîtront ici.</p><a href="/sorties" className={`${buttonClass} mt-5`}>Découvrir les sorties <ArrowRight size={16} /></a></div>}<div className="mt-8 space-y-4">{paiements.map((paiement) => <article key={paiement.id} className="rounded-2xl border border-campus-slate-200 bg-white p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${statutClass[paiement.statut] ?? statutClass.EnAttente}`}>{statutLabel[paiement.statut] ?? paiement.statut}</span><span className="text-xs font-semibold text-slate-500">{paiement.fournisseur} · Réservation {paiement.codeReservation}</span></div><h2 className="mt-3 text-xl font-semibold">{paiement.sortieTitre}</h2><div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600"><span className="flex items-center gap-2"><CalendarDays size={16} className="text-campus-teal-700" />Sortie le {formatDate(paiement.dateSortie)}</span><span>Créé le {format(parseISO(paiement.dateCreation), 'd MMM yyyy · HH:mm', { locale: fr })}</span>{paiement.dateConfirmation && <span>Confirmé le {format(parseISO(paiement.dateConfirmation), 'd MMM yyyy · HH:mm', { locale: fr })}</span>}</div><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-campus-slate-200 pt-4"><p className="text-lg font-semibold">{Number(paiement.montant).toLocaleString('fr-FR')} FCFA</p><div className="flex flex-wrap gap-3"><a href={`/sorties/${paiement.sortieId}`} className={secondaryButton}>Voir la sortie <ArrowRight size={15} /></a>{paiement.statut === 'EnAttente' && <button disabled={busyId === paiement.id} onClick={() => payer(paiement)} className={`${buttonClass} min-h-10 px-4`}>{busyId === paiement.id ? 'Ouverture…' : 'Payer maintenant'} <ArrowRight size={15} /></button>}</div></div></article>)}</div></StudentLayout>
}

export function TicketsPage() {
  const [tickets, setTickets] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [ticketAffiche, setTicketAffiche] = useState(null)

  useEffect(() => {
    api.get('/tickets/miennes')
      .then(setTickets)
      .catch((cause) => setError(cause.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!ticketAffiche) return
    function fermerAvecEchap(event) {
      if (event.key === 'Escape') setTicketAffiche(null)
    }
    window.addEventListener('keydown', fermerAvecEchap)
    return () => window.removeEventListener('keydown', fermerAvecEchap)
  }, [ticketAffiche])

  return <StudentLayout>
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-campus-teal-700">Espace &Eacute;tudiant &middot; ISGG</p>
    <h1 className="mt-2 text-4xl font-semibold tracking-tight">Mes tickets</h1>
    <p className="mt-3 text-slate-600">Retrouvez, consultez et t&eacute;l&eacute;chargez les tickets &eacute;mis apr&egrave;s confirmation de vos paiements.</p>
    {error && <ErrorMessage>{error}</ErrorMessage>}
    {loading ? <p className="mt-8 rounded-2xl border border-campus-slate-200 bg-white p-8 text-center text-sm text-slate-500">Chargement de vos tickets&hellip;</p> : tickets.length === 0 && !error ? <div className="mt-8 rounded-2xl border border-campus-slate-200 bg-white p-8 text-center"><TicketCheck className="mx-auto text-campus-teal-700" size={30} /><p className="mt-3 text-lg font-semibold">Aucun ticket pour le moment</p><p className="mt-2 text-sm text-slate-600">Un ticket sera cr&eacute;&eacute; apr&egrave;s confirmation du paiement d&rsquo;une sortie.</p><a href="/sorties" className={`${buttonClass} mt-5`}>D&eacute;couvrir les sorties <ArrowRight size={16} /></a></div> : <div className="mt-8 space-y-4">
      {tickets.map((ticket) => <article key={ticket.id} className="rounded-2xl border border-campus-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wider text-campus-teal-700">Ticket {formatTicketNumber(ticket.numero)}</p><h2 className="mt-2 text-xl font-semibold">{ticket.sortieTitre}</h2></div>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setTicketAffiche(ticket)} className={`${secondaryButton} min-h-10 px-4`}><Eye size={16} /> Voir le ticket</button><a href={`/api/tickets/${ticket.id}/pdf`} download className={`${buttonClass} min-h-10 px-4`}><Download size={16} /> T&eacute;l&eacute;charger le PDF</a></div>
        </div>
        <div className="mt-5 grid gap-4 border-t border-campus-slate-200 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <p><span className="block text-xs font-semibold uppercase text-slate-500">&Eacute;tudiant</span><span className="mt-1 block font-medium">{ticket.prenom} {ticket.nom}</span></p>
          <p><span className="block text-xs font-semibold uppercase text-slate-500">Matricule</span><span className="mt-1 block font-medium">{ticket.matricule}</span></p>
          <p><span className="block text-xs font-semibold uppercase text-slate-500">Fili&egrave;re &middot; Niveau</span><span className="mt-1 block font-medium">{ticket.filiere} &middot; {ticket.niveau}</span></p>
          <p><span className="block text-xs font-semibold uppercase text-slate-500">D&eacute;part</span><span className="mt-1 block font-medium">{formatDate(ticket.dateSortie)} &agrave; {ticket.heureDepart?.slice(0, 5)}</span></p>
          <p><span className="block text-xs font-semibold uppercase text-slate-500">Lieu</span><span className="mt-1 block font-medium">{ticket.lieuDepart}</span></p>
          <p><span className="block text-xs font-semibold uppercase text-slate-500">Montant pay&eacute;</span><span className="mt-1 block font-semibold text-campus-teal-700">{formatTicketAmount(ticket.montantPaye)}</span></p>
        </div>
      </article>)}
    </div>}
    {ticketAffiche && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-campus-navy-950/65 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setTicketAffiche(null) }}>
      <section role="dialog" aria-modal="true" aria-labelledby="apercu-ticket-title" className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="relative bg-campus-navy-950 px-6 py-7 text-white sm:px-9"><button type="button" onClick={() => setTicketAffiche(null)} aria-label="Fermer l'apercu du ticket" className="absolute right-4 top-4 grid size-10 place-items-center rounded-full border border-white/20 text-2xl leading-none text-white transition hover:bg-white/10">&times;</button><p className="text-xs font-bold uppercase tracking-[0.22em] text-campus-teal-300">CAMPUS GO &middot; ISGG B&eacute;nin</p><p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">Ticket de sortie</p><h2 id="apercu-ticket-title" className="mt-2 pr-8 text-2xl font-semibold sm:text-3xl">{ticketAffiche.sortieTitre}</h2><div className="mt-5 inline-flex rounded-xl border border-campus-teal-400/50 bg-campus-teal-400/10 px-4 py-2 font-mono text-sm font-bold tracking-[0.12em] text-campus-teal-200">{formatTicketNumber(ticketAffiche.numero)}</div></div>
        <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-9"><div><p className="text-xs font-bold uppercase tracking-wider text-campus-teal-700">&Eacute;tudiant</p><p className="mt-2 text-lg font-semibold">{ticketAffiche.prenom} {ticketAffiche.nom}</p><p className="mt-1 text-sm text-slate-600">Matricule : {ticketAffiche.matricule}</p><p className="mt-1 text-sm text-slate-600">{ticketAffiche.filiere} &middot; {ticketAffiche.niveau}</p></div><div><p className="text-xs font-bold uppercase tracking-wider text-campus-teal-700">D&eacute;part</p><p className="mt-2 font-semibold">{formatDate(ticketAffiche.dateSortie)} &agrave; {ticketAffiche.heureDepart?.slice(0, 5)}</p><p className="mt-1 text-sm text-slate-600">{ticketAffiche.lieuDepart}</p></div><div className="sm:col-span-2"><div className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 px-5 py-4"><span className="text-sm font-medium text-slate-600">Montant pay&eacute;</span><span className="text-lg font-bold text-campus-navy-950">{formatTicketAmount(ticketAffiche.montantPaye)}</span></div></div></div>
        <div className="flex flex-wrap justify-end gap-3 border-t border-campus-slate-200 bg-slate-50 px-6 py-4 sm:px-9"><button type="button" onClick={() => setTicketAffiche(null)} className={secondaryButton}>Fermer</button><a href={`/api/tickets/${ticketAffiche.id}/pdf`} download className={buttonClass}><Download size={16} /> T&eacute;l&eacute;charger le PDF</a></div>
      </section>
    </div>}
  </StudentLayout>
}

export function PaiementRetourPage() {
  const paiementId = new URLSearchParams(window.location.search).get('paiementId')
  const [resultat, setResultat] = useState(null)
  const [error, setError] = useState(paiementId ? '' : feedbackMessages.paymentReferenceMissing)
  const [loading, setLoading] = useState(Boolean(paiementId))
  const confirmationNotifiee = useRef(false)
  useEffect(() => {
    if (!paiementId) return
    api.get(`/paiements/${paiementId}/verifier`)
      .then(setResultat)
      .catch((cause) => setError(cause.message))
      .finally(() => setLoading(false))
  }, [paiementId])

  const paye = resultat?.statutPaiement === 'Reussi'
  const reservationAnnulee = resultat?.statutReservation === 'Annulee'
  const paiementApresAnnulation = paye && reservationAnnulee
  const enAttente = resultat?.statutPaiement === 'EnAttente'
  useEffect(() => {
    if (loading || confirmationNotifiee.current) return
    if (paiementApresAnnulation) notifyWarning(feedbackMessages.paymentReceivedAfterCancellation)
    else if (paye) notifySuccess(feedbackMessages.paymentConfirmed)
    else if (enAttente) notifyWarning(feedbackMessages.paymentPending)
    else if (resultat?.statutPaiement === 'Annule') notifyWarning(feedbackMessages.paymentCancelled)
    else if (resultat) notifyErrorMessage(feedbackMessages.paymentFailed)
    confirmationNotifiee.current = true
  }, [enAttente, loading, paiementApresAnnulation, paye, resultat])
  return <StudentLayout><section className="mx-auto mt-12 max-w-2xl rounded-3xl border border-campus-slate-200 bg-white p-7 text-center shadow-sm sm:p-10"><span className={`mx-auto grid size-14 place-items-center rounded-full text-2xl font-bold ${paiementApresAnnulation ? 'bg-amber-50 text-amber-700' : paye ? 'bg-emerald-50 text-emerald-700' : enAttente || loading ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>{loading ? '…' : paye ? '✓' : enAttente ? '…' : '!'}</span><h1 className="mt-5 text-3xl font-semibold">{loading ? 'Vérification du paiement' : paiementApresAnnulation ? 'Paiement reçu après annulation' : paye ? 'Paiement confirmé' : enAttente ? 'Paiement encore en attente' : 'Paiement non confirmé'}</h1><p className="mt-3 leading-6 text-slate-600">{loading ? 'Nous vérifions le statut auprès de FedaPay.' : paiementApresAnnulation ? feedbackMessages.paymentReceivedAfterCancellation : paye ? 'Votre réservation est confirmée.' : enAttente ? 'La transaction est encore en cours. Consultez vos réservations pour relancer la vérification.' : error || 'La réservation n’a pas été confirmée.'}</p>{error && !loading && <ErrorMessage>{error}</ErrorMessage>}<div className="mt-7 flex flex-wrap justify-center gap-3"><a href="/reservations" className={buttonClass}>Mes réservations</a><a href="/sorties" className={secondaryButton}>Retour aux sorties</a></div></section></StudentLayout>
}

function StatusBadge({ status }) {
  const styles = status === 'Confirmee' ? 'bg-campus-teal-50 text-campus-teal-700' : status === 'Annulee' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'
  const label = status === 'Confirmee' ? 'Confirmée' : status === 'Annulee' ? 'Annulée' : 'En attente de paiement'
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles}`}>{label}</span>
}
