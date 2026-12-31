import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  LoaderCircle,
  MapPin,
  Search,
  TicketCheck,
  Users,
  X,
} from 'lucide-react'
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
import logoIsgg from '@/assets/logo-isgg.png'

const fieldClass = 'cg-field'
const buttonClass = 'cg-btn cg-btn-primary'
const secondaryButton = 'cg-btn cg-btn-secondary'
const spinnerClass = 'animate-spin motion-reduce:animate-none'

function formatDate(value) {
  return format(parseISO(value), 'd MMMM yyyy', { locale: fr })
}

function AuthFrame({ children, title, subtitle, titleClass = '' }) {
  return (
    <div className="relative min-h-screen bg-campus-sand-50 lg:grid lg:grid-cols-2">
      <a href="#contenu" className="cg-skip-link">Aller au contenu principal</a>
      <aside className="relative hidden min-h-screen overflow-hidden bg-campus-ink-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <img
          src={authImage}
          alt="Étudiants de l’ISGG réunis avant une sortie académique"
          className="absolute inset-0 size-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-campus-ink-950 via-campus-ink-950/60 to-campus-ink-950/45"
        />
        <div className="relative flex flex-wrap items-center gap-4">
          <span className="inline-flex shrink-0 rounded-2xl bg-white p-2.5 shadow-sm">
            <img
              src={logoIsgg}
              alt="Logo officiel de l’ISGG — Institut Supérieur de Génie Civil et de Gestion"
              className="h-14 w-auto"
            />
          </span>
          <CampusGoBrand />
        </div>
        <div className="relative max-w-xl pb-4">
          <p className="font-heading text-4xl font-extrabold leading-[1.06] tracking-[-0.03em]">
            Votre prochaine expérience <span className="text-campus-brand-500">commence ici.</span>
          </p>
          <p className="mt-5 max-w-lg leading-7 text-campus-sand-200">
            Retrouvez les sorties académiques, vos réservations et les expériences du campus.
          </p>
          <p className="mt-8 border-t border-white/20 pt-5 text-[13px] font-semibold uppercase tracking-widest text-campus-brand-300">
            ISGG · Institut Supérieur de Génie Civil et de Gestion
          </p>
        </div>
      </aside>
      <main id="contenu" tabIndex={-1} className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 lg:hidden">
            <span className="inline-flex shrink-0 rounded-2xl bg-white p-2 shadow-sm ring-1 ring-campus-sand-200">
              <img
                src={logoIsgg}
                alt="Logo officiel de l’ISGG — Institut Supérieur de Génie Civil et de Gestion"
                className="h-12 w-auto"
              />
            </span>
            <CampusGoBrand tone="light" />
          </div>
          <a href="/" className="cg-btn cg-btn-secondary cg-btn-sm w-fit sm:ml-auto">
            <ArrowLeft aria-hidden="true" size={16} /> Retour à l’accueil
          </a>
        </div>
        <div className="mx-auto my-auto w-full max-w-xl py-10">
          <section className="cg-card-elevated p-6 sm:p-9">
            <h1 className={`cg-page-title ${titleClass}`}>{title}</h1>
            {subtitle && <p className="mt-2 text-sm leading-6 text-campus-ink-700">{subtitle}</p>}
            {children}
          </section>
        </div>
      </main>
    </div>
  )
}

function ErrorMessage({ children, className = '' }) {
  if (!children) return null
  return (
    <p role="alert" className={`mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800 ${className}`}>
      {children}
    </p>
  )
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
        <div>
          <label htmlFor="login-identifiant" className="cg-label">Adresse e-mail ou matricule</label>
          <input id="login-identifiant" required name="identifiant" autoComplete="username" className={fieldClass} placeholder="exemple@gmail.com" />
        </div>
        <div>
          <label htmlFor="login-mot-de-passe" className="cg-label">Mot de passe</label>
          <span className="relative mt-2 block">
            <input id="login-mot-de-passe" required name="motDePasse" type={showPassword ? 'text' : 'password'} autoComplete="current-password" className={fieldClass + ' mt-0 pr-12'} placeholder="Entrez votre mot de passe" />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              aria-pressed={showPassword}
              className="absolute inset-y-1 right-1.5 grid w-10 place-items-center rounded-lg text-campus-ink-600 transition hover:bg-campus-brand-50 hover:text-campus-brand-700"
            >
              {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
            </button>
          </span>
        </div>
        <ErrorMessage>{error}</ErrorMessage>
        <button type="submit" disabled={busy} className={`${buttonClass} w-full`}>
          {busy ? (
            <>
              <LoaderCircle aria-hidden="true" size={17} className={spinnerClass} /> Connexion
            </>
          ) : (
            <>
              Se connecter <ArrowRight aria-hidden="true" size={17} />
            </>
          )}
        </button>
      </form>
      <p className="mt-6 border-t border-campus-sand-200 pt-5 text-center text-sm text-campus-ink-700">
        Pas encore de compte ? <a href="/inscription" className="cg-link">Créer un compte étudiant</a>
      </p>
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
    <AuthFrame title="Créer un compte étudiant" titleClass="text-center">
      <form onSubmit={submit} onChange={() => { setFieldErrors({}); setError('') }} className="mx-auto mt-7 grid w-full max-w-md gap-x-4 gap-y-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><FormErrorSummary errors={fieldErrors} /></div>
        <div>
          <label htmlFor="signup-nom" className="cg-label">Nom</label>
          <input id="signup-nom" required maxLength="100" name="nom" className={fieldClass} />
        </div>
        <div>
          <label htmlFor="signup-prenom" className="cg-label">Prénom</label>
          <input id="signup-prenom" required maxLength="100" name="prenom" className={fieldClass} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="signup-matricule" className="cg-label">Matricule</label>
          <input id="signup-matricule" required maxLength="50" name="matricule" className={fieldClass} placeholder="Ex. ISGG-2026-0418" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="signup-email" className="cg-label">Adresse e-mail</label>
          <input id="signup-email" required type="email" maxLength="150" name="email" className={fieldClass} placeholder="exemple@gmail.com" />
        </div>
        <div>
          <label htmlFor="signup-filiere" className="cg-label">Filière</label>
          <select id="signup-filiere" required name="filiere" defaultValue="" className={fieldClass}>
            <option value="" disabled>{catalogueCharge ? 'Choisir' : 'Chargement'}</option>
            {catalogue.filieres.map((filiere) => <option key={filiere} value={filiere}>{filiere}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="signup-niveau" className="cg-label">Niveau</label>
          <select id="signup-niveau" required name="niveau" defaultValue="" className={fieldClass}>
            <option value="" disabled>{catalogueCharge ? 'Choisir' : 'Chargement'}</option>
            {catalogue.niveaux.map((niveau) => <option key={niveau} value={niveau}>{niveau}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="signup-mot-de-passe" className="cg-label">Mot de passe</label>
          <span className="relative mt-2 block">
            <input id="signup-mot-de-passe" required minLength="8" maxLength="128" type={showPassword ? 'text' : 'password'} name="motDePasse" autoComplete="new-password" className={fieldClass + ' mt-0 pr-12'} />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              aria-pressed={showPassword}
              className="absolute inset-y-1 right-1.5 grid w-10 place-items-center rounded-lg text-campus-ink-600 transition hover:bg-campus-brand-50 hover:text-campus-brand-700"
            >
              {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
            </button>
          </span>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="signup-confirmation" className="cg-label">Confirmer le mot de passe</label>
          <span className="relative mt-2 block">
            <input id="signup-confirmation" required minLength="8" maxLength="128" type={showConfirmation ? 'text' : 'password'} name="confirmation" autoComplete="new-password" className={fieldClass + ' mt-0 pr-12'} />
            <button
              type="button"
              onClick={() => setShowConfirmation((visible) => !visible)}
              aria-label={showConfirmation ? 'Masquer la confirmation du mot de passe' : 'Afficher la confirmation du mot de passe'}
              aria-pressed={showConfirmation}
              className="absolute inset-y-1 right-1.5 grid w-10 place-items-center rounded-lg text-campus-ink-600 transition hover:bg-campus-brand-50 hover:text-campus-brand-700"
            >
              {showConfirmation ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
            </button>
          </span>
        </div>
        <ErrorMessage className="sm:col-span-2">{error}</ErrorMessage>
        <button type="submit" disabled={busy || !catalogueCharge || catalogue.filieres.length === 0 || catalogue.niveaux.length === 0} className={`${buttonClass} w-full sm:col-span-2`}>
          {busy ? (
            <>
              <LoaderCircle aria-hidden="true" size={17} className={spinnerClass} /> Création
            </>
          ) : (
            <>
              Créer mon compte <ArrowRight aria-hidden="true" size={17} />
            </>
          )}
        </button>
      </form>
      <p className="mt-6 border-t border-campus-sand-200 pt-5 text-center text-sm text-campus-ink-700">
        Vous avez déjà un compte ? <a href="/connexion" className="cg-link">Se connecter</a>
      </p>
    </AuthFrame>
  )
}

function StudentLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-campus-sand-50 text-campus-ink-950">
      <a href="#contenu" className="cg-skip-link">Aller au contenu principal</a>
      <StudentNavbar />
      <main id="contenu" tabIndex={-1} className="mx-auto min-h-[65vh] w-full max-w-7xl flex-1 px-5 py-12 sm:px-8 lg:px-12">
        {children}
      </main>
      <StudentFooter />
    </div>
  )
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

  return (
    <StudentLayout>
      <h1 className="cg-page-title">Découvrir les sorties</h1>
      <p className="cg-lead mt-3">Recherchez une sortie par nom, lieu ou description, puis affinez les résultats selon vos critères.</p>

      {error && <ErrorMessage>{error}</ErrorMessage>}

      <section aria-label="Recherche et filtres des sorties" className="cg-card-elevated mt-8 p-5 sm:p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="filtre-recherche" className="cg-label">Rechercher</label>
            <span className="relative mt-2 block">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-campus-ink-500">
                <Search aria-hidden="true" size={18} />
              </span>
              <input id="filtre-recherche" type="search" value={recherche} onChange={(event) => setRecherche(event.target.value)} className={fieldClass + ' mt-0 pl-11'} placeholder="Titre, lieu, description, public concerné" />
            </span>
          </div>
          <div>
            <label htmlFor="filtre-type" className="cg-label">Type de sortie</label>
            <select id="filtre-type" value={type} onChange={(event) => setType(event.target.value)} className={fieldClass}>
              <option value="">Tous les types</option>
              {typesDisponibles.map((typeSortie) => <option key={typeSortie} value={typeSortie}>{typeSortie}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="filtre-tarif" className="cg-label">Tarif</label>
            <select id="filtre-tarif" value={tarif} onChange={(event) => setTarif(event.target.value)} className={fieldClass}>
              <option value="tous">Tous les tarifs</option>
              <option value="payant">Payantes</option>
              <option value="gratuit">Gratuites</option>
            </select>
          </div>
          <div className="flex items-end md:col-span-2">
            <button type="button" onClick={reinitialiserFiltres} disabled={!filtresActifs} className={secondaryButton + ' w-full'}>
              Réinitialiser les filtres
            </button>
          </div>
        </div>
      </section>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <h2 className="cg-h3 flex items-center gap-2">
          {loading ? (
            <>
              <LoaderCircle aria-hidden="true" size={20} className={spinnerClass} /> Recherche des sorties
            </>
          ) : resultatLabel}
        </h2>
        {filtresActifs && (
          <button type="button" onClick={reinitialiserFiltres} className="cg-link text-sm">
            Effacer les critères
          </button>
        )}
      </div>

      {!loading && !error && sortiesFiltrees.length === 0 && (
        <div className="cg-card mt-5 p-8 text-center">
          <p className="cg-h3">{sorties.length === 0 ? 'Aucune sortie publiée pour le moment.' : 'Aucune sortie ne correspond à ces critères.'}</p>
          {sorties.length > 0 && <button type="button" onClick={reinitialiserFiltres} className={secondaryButton + ' mt-5'}>Afficher toutes les sorties</button>}
        </div>
      )}

      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {sortiesFiltrees.map((sortie) => (
          <article key={sortie.id} className="cg-card flex flex-col overflow-hidden">
            {sortie.imageUrl && <img src={sortie.imageUrl} alt={'Illustration : ' + sortie.titre} className="h-48 w-full object-cover" />}
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-campus-brand-50 px-3 py-1 text-[13px] font-semibold text-campus-brand-800">{sortie.typeSortie}</span>
                <span className="text-[13px] font-medium text-campus-ink-600">{sortie.placesDisponibles} place(s)</span>
              </div>
              <h2 className="cg-h3 mt-5">{sortie.titre}</h2>
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-campus-ink-700">{sortie.description}</p>
              <div className="mt-5 space-y-2 text-sm text-campus-ink-700">
                <p className="flex items-center gap-2"><CalendarDays aria-hidden="true" size={16} className="text-campus-brand-600" />{formatDate(sortie.dateSortie)}</p>
                <p className="flex items-center gap-2"><MapPin aria-hidden="true" size={16} className="text-campus-brand-600" />{sortie.lieu}</p>
              </div>
              <div className="mt-auto flex items-center justify-between gap-3 border-t border-campus-sand-200 pt-4">
                <span className="text-sm font-semibold text-campus-ink-950">{Number(sortie.prix).toLocaleString('fr-FR')} FCFA</span>
                <a href={'/sorties/' + sortie.id} className={`${buttonClass} cg-btn-sm`}>Voir le détail <ArrowRight aria-hidden="true" size={16} /></a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </StudentLayout>
  )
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
  return (
    <StudentLayout>
      <a href="/sorties" className="cg-link inline-flex items-center gap-2 text-sm"><ArrowLeft aria-hidden="true" size={16} /> Toutes les sorties</a>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {pendingReservationId && error && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            setError('')
            try {
              const checkout = await api.post(`/paiements/reservations/${pendingReservationId}/checkout`)
              window.location.assign(checkout.checkoutUrl)
            } catch (cause) {
              setError(cause.message)
            } finally {
              setBusy(false)
            }
          }}
          className={`${buttonClass} mt-3`}
        >
          {busy ? (
            <>
              <LoaderCircle aria-hidden="true" size={17} className={spinnerClass} /> Réessayer le paiement
            </>
          ) : (
            <>
              Réessayer le paiement <ArrowRight aria-hidden="true" size={16} />
            </>
          )}
        </button>
      )}
      {sortie && (
        <>
          {sortie.imageUrl && <img src={sortie.imageUrl} alt={`Illustration : ${sortie.titre}`} className="mt-5 h-64 w-full rounded-3xl object-cover sm:h-96" />}
          <div className="mt-5 rounded-3xl bg-campus-ink-950 px-6 py-12 text-white sm:px-10">
            <span className="rounded-full border border-white/30 bg-white/5 px-3 py-1 text-[13px] font-semibold text-campus-sand-100">{sortie.typeSortie}</span>
            <h1 className="cg-page-title mt-5 max-w-4xl text-white">{sortie.titre}</h1>
            <p className="mt-4 flex items-center gap-2 text-campus-sand-200"><MapPin aria-hidden="true" size={17} />{sortie.lieu}</p>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <section className="cg-card p-6 sm:p-8">
              <h2 className="cg-h2">Présentation de la sortie</h2>
              <p className="cg-body mt-4 whitespace-pre-line">{sortie.description}</p>
              <h2 className="cg-h2 mt-8">Informations principales</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Fact icon={<CalendarDays aria-hidden="true" size={18} />} label="Date de départ" value={formatDate(sortie.dateSortie)} />
                <Fact icon={<Clock3 aria-hidden="true" size={18} />} label="Heure de départ" value={sortie.heureDebut?.slice(0, 5) ?? '—'} />
                <Fact icon={<MapPin aria-hidden="true" size={18} />} label="Lieu" value={sortie.lieu} />
                <Fact icon={<Users aria-hidden="true" size={18} />} label="Public concerné" value={sortie.publicConcerne} />
                <Fact icon={<CalendarDays aria-hidden="true" size={18} />} label="Date limite de réservation" value={formatDate(sortie.dateLimiteReservation)} />
                <Fact icon={<CreditCard aria-hidden="true" size={18} />} label="Frais" value={sortie.prix === 0 ? 'Gratuit' : Number(sortie.prix).toLocaleString('fr-FR') + ' FCFA'} />
              </div>
            </section>
            <aside className="cg-card-elevated h-fit p-6">
              <p className="text-[13px] font-bold uppercase tracking-widest text-campus-brand-700">Places disponibles</p>
              <p className="mt-2 text-2xl font-bold text-campus-ink-950">{sortie.placesDisponibles} sur {sortie.nombrePlaces}</p>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-campus-sand-100">
                <div className="h-full rounded-full bg-campus-brand-500" style={{ width: `${Math.max(0, Math.min(100, (sortie.reservationsConfirmees / sortie.nombrePlaces) * 100))}%` }} />
              </div>
              <p className="mt-5 text-sm leading-6 text-campus-ink-700">Réservation jusqu’au {formatDate(sortie.dateLimiteReservation)}.</p>
              {sortie.prix > 0 && (
                <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] leading-6 text-amber-900">
                  Sandbox FedaPay utilise Momo Test. Pour simuler un paiement réussi, utilisez 64000001 ou 66000001 si un numéro est demandé. La réservation est confirmée uniquement après validation du paiement.
                </p>
              )}
              <button disabled={busy || sortie.placesDisponibles < 1} onClick={reserve} className={`${buttonClass} mt-6 w-full`}>
                {busy ? (
                  <>
                    <LoaderCircle aria-hidden="true" size={17} className={spinnerClass} /> Ouverture du paiement
                  </>
                ) : (
                  <>
                    {sortie.prix > 0 ? 'Réserver et payer' : 'Réserver ma place'} <ArrowRight aria-hidden="true" size={17} />
                  </>
                )}
              </button>
            </aside>
          </div>
        </>
      )}
    </StudentLayout>
  )
}

function Fact({ icon, label, value }) {
  return (
    <div className="flex gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-campus-brand-50 text-campus-brand-700">{icon}</span>
      <div>
        <p className="text-[13px] font-bold uppercase tracking-wide text-campus-ink-600">{label}</p>
        <p className="mt-1 font-semibold text-campus-ink-950">{value}</p>
      </div>
    </div>
  )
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
  return (
    <StudentLayout>
      <h1 className="cg-page-title">Mes réservations</h1>
      <p className="cg-lead mt-3">Retrouvez vos prochaines expériences académiques et gérez vos inscriptions.</p>
      {notice && <p role="status" className="mt-6 rounded-xl bg-campus-brand-50 p-4 text-sm font-medium text-campus-brand-800">{notice}</p>}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {reservations.length === 0 && !error && (
        <div className="cg-card-elevated mt-8 p-8 text-center">
          <p className="cg-h3">Aucune réservation pour le moment</p>
          <p className="mt-2 text-sm leading-6 text-campus-ink-700">Parcourez les sorties du campus pour trouver votre prochaine expérience.</p>
          <a href="/sorties" className={`${buttonClass} mt-5`}>Découvrir les sorties <ArrowRight aria-hidden="true" size={16} /></a>
        </div>
      )}
      <div className="mt-8 space-y-4">
        {reservations.map((reservation) => (
          <article key={reservation.id} className="cg-card p-4 sm:p-6">
            <div className="flex items-start gap-4 sm:gap-6">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <StatusBadge status={reservation.statut} />
                  <span className="text-[13px] font-semibold tracking-wide text-campus-ink-600">CODE : {reservation.codeReservation}</span>
                </div>
                <h2 className="cg-h3 mt-3">{reservation.sortieTitre}</h2>
                <div className="mt-3 space-y-2 text-sm text-campus-ink-700">
                  <span className="flex items-center gap-2"><CalendarDays aria-hidden="true" size={16} className="shrink-0 text-campus-brand-600" />{formatDate(reservation.dateSortie)}</span>
                  <span className="flex items-center gap-2"><MapPin aria-hidden="true" size={16} className="shrink-0 text-campus-brand-600" />{reservation.lieu}</span>
                  {reservation.statut === 'EnAttentePaiement' && <span className="block font-medium text-amber-800">Montant à régler : {Number(reservation.prix).toLocaleString('fr-FR')} FCFA</span>}
                </div>
              </div>
              {reservation.sortieImageUrl && <img src={reservation.sortieImageUrl} alt={'Illustration de la sortie : ' + reservation.sortieTitre} loading="lazy" className="h-20 w-20 shrink-0 rounded-xl object-cover ring-1 ring-campus-sand-200 sm:h-28 sm:w-36" />}
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-campus-sand-200 pt-4 sm:gap-3">
              <a href={'/sorties/' + reservation.sortieId} className={`${buttonClass} cg-btn-sm`}>Voir les détails <ArrowRight aria-hidden="true" size={15} /></a>
              {reservation.statut === 'EnAttentePaiement' && (
                <button disabled={paymentBusyId === reservation.id} onClick={() => payer(reservation.id)} className={`${buttonClass} cg-btn-sm`}>
                  {paymentBusyId === reservation.id ? (
                    <>
                      <LoaderCircle aria-hidden="true" size={16} className={spinnerClass} /> Ouverture
                    </>
                  ) : (
                    <>
                      Payer maintenant <ArrowRight aria-hidden="true" size={15} />
                    </>
                  )}
                </button>
              )}
              {reservation.statut !== 'Annulee' && (reservation.statut !== 'Confirmee' || reservation.prix === 0) && (
                <button onClick={() => setReservationToCancel(reservation)} className="cg-btn cg-btn-danger cg-btn-sm">Annuler</button>
              )}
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
  )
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
    Annule: 'bg-campus-sand-100 text-campus-ink-600',
  }

  return (
    <StudentLayout>
      <h1 className="cg-page-title">Mes paiements</h1>
      <p className="cg-lead mt-3">Consultez les paiements liés à vos réservations et reprenez un paiement en attente.</p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {paiements.length === 0 && !error && (
        <div className="cg-card-elevated mt-8 p-8 text-center">
          <CreditCard aria-hidden="true" className="mx-auto text-campus-brand-600" size={28} />
          <p className="cg-h3 mt-3">Aucun paiement pour le moment</p>
          <p className="mt-2 text-sm leading-6 text-campus-ink-700">Les paiements de vos réservations apparaîtront ici.</p>
          <a href="/sorties" className={`${buttonClass} mt-5`}>Découvrir les sorties <ArrowRight aria-hidden="true" size={16} /></a>
        </div>
      )}
      <div className="mt-8 space-y-4">
        {paiements.map((paiement) => (
          <article key={paiement.id} className="cg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${statutClass[paiement.statut] ?? statutClass.EnAttente}`}>{statutLabel[paiement.statut] ?? paiement.statut}</span>
              <span className="text-[13px] font-semibold text-campus-ink-600">{paiement.fournisseur} · Réservation {paiement.codeReservation}</span>
            </div>
            <h2 className="cg-h3 mt-3">{paiement.sortieTitre}</h2>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-campus-ink-700">
              <span className="flex items-center gap-2"><CalendarDays aria-hidden="true" size={16} className="text-campus-brand-600" />Sortie le {formatDate(paiement.dateSortie)}</span>
              <span>Créé le {format(parseISO(paiement.dateCreation), 'd MMM yyyy · HH:mm', { locale: fr })}</span>
              {paiement.dateConfirmation && <span>Confirmé le {format(parseISO(paiement.dateConfirmation), 'd MMM yyyy · HH:mm', { locale: fr })}</span>}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-campus-sand-200 pt-4">
              <p className="text-lg font-bold text-campus-ink-950">{Number(paiement.montant).toLocaleString('fr-FR')} FCFA</p>
              <div className="flex flex-wrap gap-3">
                <a href={`/sorties/${paiement.sortieId}`} className={`${secondaryButton} cg-btn-sm`}>Voir la sortie <ArrowRight aria-hidden="true" size={15} /></a>
                {paiement.statut === 'EnAttente' && (
                  <button disabled={busyId === paiement.id} onClick={() => payer(paiement)} className={`${buttonClass} cg-btn-sm`}>
                    {busyId === paiement.id ? (
                      <>
                        <LoaderCircle aria-hidden="true" size={16} className={spinnerClass} /> Ouverture
                      </>
                    ) : (
                      <>
                        Payer maintenant <ArrowRight aria-hidden="true" size={15} />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </StudentLayout>
  )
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

  return (
    <StudentLayout>
      <h1 className="cg-page-title">Mes tickets</h1>
      <p className="cg-lead mt-3">Retrouvez, consultez et téléchargez les tickets émis après confirmation de vos paiements.</p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {loading ? (
        <p className="cg-card-elevated mt-8 flex items-center justify-center gap-3 p-8 text-center text-sm text-campus-ink-600">
          <LoaderCircle aria-hidden="true" size={20} className={spinnerClass} /> Chargement de vos tickets
        </p>
      ) : tickets.length === 0 && !error ? (
        <div className="cg-card-elevated mt-8 p-8 text-center">
          <TicketCheck aria-hidden="true" className="mx-auto text-campus-brand-600" size={30} />
          <p className="cg-h3 mt-3">Aucun ticket pour le moment</p>
          <p className="mt-2 text-sm leading-6 text-campus-ink-700">Un ticket sera créé après confirmation du paiement d’une sortie.</p>
          <a href="/sorties" className={`${buttonClass} mt-5`}>Découvrir les sorties <ArrowRight aria-hidden="true" size={16} /></a>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {tickets.map((ticket) => (
            <article key={ticket.id} className="cg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold uppercase tracking-wider text-campus-brand-700">Ticket {formatTicketNumber(ticket.numero)}</p>
                  <h2 className="cg-h3 mt-2">{ticket.sortieTitre}</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setTicketAffiche(ticket)} className={`${secondaryButton} cg-btn-sm`}><Eye aria-hidden="true" size={16} /> Voir le ticket</button>
                  <a href={`/api/tickets/${ticket.id}/pdf`} download className={`${buttonClass} cg-btn-sm`}><Download aria-hidden="true" size={16} /> Télécharger le PDF</a>
                </div>
              </div>
              <div className="mt-5 grid gap-4 border-t border-campus-sand-200 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <p><span className="block text-[13px] font-semibold uppercase tracking-wide text-campus-ink-600">Étudiant</span><span className="mt-1 block font-medium text-campus-ink-950">{ticket.prenom} {ticket.nom}</span></p>
                <p><span className="block text-[13px] font-semibold uppercase tracking-wide text-campus-ink-600">Matricule</span><span className="mt-1 block font-medium text-campus-ink-950">{ticket.matricule}</span></p>
                <p><span className="block text-[13px] font-semibold uppercase tracking-wide text-campus-ink-600">Filière · Niveau</span><span className="mt-1 block font-medium text-campus-ink-950">{ticket.filiere} · {ticket.niveau}</span></p>
                <p><span className="block text-[13px] font-semibold uppercase tracking-wide text-campus-ink-600">Départ</span><span className="mt-1 block font-medium text-campus-ink-950">{formatDate(ticket.dateSortie)} à {ticket.heureDepart?.slice(0, 5)}</span></p>
                <p><span className="block text-[13px] font-semibold uppercase tracking-wide text-campus-ink-600">Lieu</span><span className="mt-1 block font-medium text-campus-ink-950">{ticket.lieuDepart}</span></p>
                <p><span className="block text-[13px] font-semibold uppercase tracking-wide text-campus-ink-600">Montant payé</span><span className="mt-1 block font-semibold text-campus-brand-700">{formatTicketAmount(ticket.montantPaye)}</span></p>
              </div>
            </article>
          ))}
        </div>
      )}
      {ticketAffiche && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-campus-ink-950/65 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setTicketAffiche(null) }}>
          <section role="dialog" aria-modal="true" aria-labelledby="apercu-ticket-title" className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-campus-sand-200 bg-white shadow-2xl">
            <div className="relative bg-campus-ink-950 px-6 py-7 text-white sm:px-9">
              <button type="button" onClick={() => setTicketAffiche(null)} aria-label="Fermer l’aperçu du ticket" className="absolute right-4 top-4 grid size-10 place-items-center rounded-full border border-white/20 text-white transition hover:bg-white/10">
                <X aria-hidden="true" size={18} />
              </button>
              <p className="text-[13px] font-bold uppercase tracking-[0.22em] text-campus-brand-300">CAMPUS GO · ISGG Bénin</p>
              <p className="mt-5 text-[13px] font-semibold uppercase tracking-[0.18em] text-campus-sand-300">Ticket de sortie</p>
              <h2 id="apercu-ticket-title" className="cg-h2 mt-2 pr-8 text-white">{ticketAffiche.sortieTitre}</h2>
              <div className="mt-5 inline-flex rounded-xl border border-campus-brand-400/50 bg-campus-brand-400/10 px-4 py-2 font-mono text-sm font-bold tracking-[0.12em] text-campus-brand-200">{formatTicketNumber(ticketAffiche.numero)}</div>
            </div>
            <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-9">
              <div>
                <p className="text-[13px] font-bold uppercase tracking-wider text-campus-brand-700">Étudiant</p>
                <p className="mt-2 text-lg font-semibold text-campus-ink-950">{ticketAffiche.prenom} {ticketAffiche.nom}</p>
                <p className="mt-1 text-sm text-campus-ink-700">Matricule : {ticketAffiche.matricule}</p>
                <p className="mt-1 text-sm text-campus-ink-700">{ticketAffiche.filiere} · {ticketAffiche.niveau}</p>
              </div>
              <div>
                <p className="text-[13px] font-bold uppercase tracking-wider text-campus-brand-700">Départ</p>
                <p className="mt-2 font-semibold text-campus-ink-950">{formatDate(ticketAffiche.dateSortie)} à {ticketAffiche.heureDepart?.slice(0, 5)}</p>
                <p className="mt-1 text-sm text-campus-ink-700">{ticketAffiche.lieuDepart}</p>
              </div>
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-campus-sand-200 bg-campus-sand-50 px-5 py-4">
                  <span className="text-sm font-medium text-campus-ink-700">Montant payé</span>
                  <span className="text-lg font-bold text-campus-ink-950">{formatTicketAmount(ticketAffiche.montantPaye)}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-3 border-t border-campus-sand-200 bg-campus-sand-50 px-6 py-4 sm:px-9">
              <button type="button" onClick={() => setTicketAffiche(null)} className={secondaryButton}>Fermer</button>
              <a href={`/api/tickets/${ticketAffiche.id}/pdf`} download className={buttonClass}><Download aria-hidden="true" size={16} /> Télécharger le PDF</a>
            </div>
          </section>
        </div>
      )}
    </StudentLayout>
  )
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
  return (
    <StudentLayout>
      <section className="cg-card-elevated mx-auto mt-12 max-w-2xl p-7 text-center sm:p-10">
        <span className={`mx-auto grid size-16 place-items-center rounded-full ${paiementApresAnnulation ? 'bg-amber-50 text-amber-700' : paye ? 'bg-emerald-50 text-emerald-700' : enAttente || loading ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
          {loading ? (
            <LoaderCircle aria-hidden="true" size={30} className={spinnerClass} />
          ) : paye ? (
            <CheckCircle2 aria-hidden="true" size={30} />
          ) : enAttente ? (
            <Clock3 aria-hidden="true" size={30} />
          ) : (
            <CircleAlert aria-hidden="true" size={30} />
          )}
        </span>
        <h1 className="cg-page-title mt-5">
          {loading ? 'Vérification du paiement' : paiementApresAnnulation ? 'Paiement reçu après annulation' : paye ? 'Paiement confirmé' : enAttente ? 'Paiement encore en attente' : 'Paiement non confirmé'}
        </h1>
        <p className="cg-lead mx-auto mt-3">
          {loading ? 'Nous vérifions le statut auprès de FedaPay.' : paiementApresAnnulation ? feedbackMessages.paymentReceivedAfterCancellation : paye ? 'Votre réservation est confirmée.' : enAttente ? 'La transaction est encore en cours. Consultez vos réservations pour relancer la vérification.' : error || 'La réservation n’a pas été confirmée.'}
        </p>
        {error && !loading && <ErrorMessage>{error}</ErrorMessage>}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a href="/reservations" className={buttonClass}>Mes réservations</a>
          <a href="/sorties" className={secondaryButton}>Retour aux sorties</a>
        </div>
      </section>
    </StudentLayout>
  )
}

function StatusBadge({ status }) {
  const styles = status === 'Confirmee' ? 'bg-emerald-50 text-emerald-700' : status === 'Annulee' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'
  const label = status === 'Confirmee' ? 'Confirmée' : status === 'Annulee' ? 'Annulée' : 'En attente de paiement'
  return <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${styles}`}>{label}</span>
}
