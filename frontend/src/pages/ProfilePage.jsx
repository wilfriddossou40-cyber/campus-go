import { useEffect, useState } from 'react'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import StudentNavbar from '@/components/navigation/StudentNavbar.jsx'
import { api } from '@/lib/api.js'

const inputClass = 'mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-campus-teal-500'
const buttonClass = 'min-h-11 w-full rounded-full bg-campus-teal-500 px-6 text-sm font-semibold text-campus-navy-950 disabled:opacity-60 sm:w-auto'
const cardClass = 'space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6'
const emptyPasswords = { motDePasseActuel: '', nouveauMotDePasse: '', confirmationMotDePasse: '' }

function Field({ label, ...props }) {
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      <input className={inputClass} {...props} />
    </label>
  )
}

function Message({ value }) {
  if (!value) return null
  const color = value.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
  return <p role={value.ok ? 'status' : 'alert'} className={`rounded-xl p-3 text-sm ${color}`}>{value.text}</p>
}

function errorText(error) {
  const fields = Object.values(error.fieldErrors ?? {}).flat()
  return error.problem?.detail || fields[0] || error.message
}

export default function ProfilePage({ role }) {
  const isStudent = role === 'Etudiant'
  const [user, setUser] = useState(null)
  const [form, setForm] = useState({ nom: '', prenom: '', email: '', motDePasseActuel: '' })
  const [passwords, setPasswords] = useState(emptyPasswords)
  const [profileMessage, setProfileMessage] = useState(null)
  const [passwordMessage, setPasswordMessage] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/auth/moi')
      .then((me) => {
        if (me.role !== role) {
          window.location.replace(me.role === 'Organisateur' ? '/organisateur/profil' : '/profil')
          return
        }
        setUser(me)
        setForm({ nom: me.nom, prenom: me.prenom, email: me.email, motDePasseActuel: '' })
      })
      .catch(() => {
        window.location.replace(`/connexion?retour=${encodeURIComponent(window.location.pathname)}`)
      })
  }, [role])

  if (!user) return <main className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-600">Chargement du profil…</main>

  const emailChanged = form.email.trim().toLowerCase() !== user.email
  const bind = (state, setState, name) => ({
    name,
    value: state[name],
    onChange: (event) => setState({ ...state, [name]: event.target.value }),
  })

  async function saveProfile(event) {
    event.preventDefault()
    setBusy(true)
    setProfileMessage(null)
    try {
      const updated = await api.put('/auth/moi', form)
      setUser(updated)
      setForm({ nom: updated.nom, prenom: updated.prenom, email: updated.email, motDePasseActuel: '' })
      setProfileMessage({ ok: true, text: 'Profil mis à jour.' })
    } catch (error) {
      setProfileMessage({ ok: false, text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }

  async function changePassword(event) {
    event.preventDefault()
    setPasswordMessage(null)
    if (passwords.nouveauMotDePasse !== passwords.confirmationMotDePasse) {
      setPasswordMessage({ ok: false, text: 'La confirmation ne correspond pas au nouveau mot de passe.' })
      return
    }
    setBusy(true)
    try {
      await api.post('/auth/changer-mot-de-passe', passwords)
      setPasswords(emptyPasswords)
      setPasswordMessage({ ok: true, text: 'Mot de passe modifié.' })
    } catch (error) {
      setPasswordMessage({ ok: false, text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }

  const readOnly = [
    ['Nom', user.nom],
    ['Prénom', user.prenom],
    ['Matricule', user.matricule],
    ['Filière', user.filiere],
    ['Niveau', user.niveau],
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      {isStudent ? <StudentNavbar /> : (
        <header className="flex flex-wrap items-center justify-between gap-3 bg-campus-navy-950 px-5 py-4 text-white">
          <CampusGoBrand />
          <a href="/organisateur" className="text-sm font-semibold text-slate-300 hover:text-white">Retour à mon espace</a>
        </header>
      )}
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900">Mon profil</h1>

        {isStudent && (
          <dl className={`${cardClass} grid gap-4 space-y-0 sm:grid-cols-2`}>
            {readOnly.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs font-semibold uppercase text-slate-500">{label}</dt>
                <dd className="break-words text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <form onSubmit={saveProfile} className={cardClass}>
          <h2 className="text-lg font-semibold text-slate-900">Mes informations</h2>
          {!isStudent && (
            <>
              <Field label="Nom" required maxLength={100} {...bind(form, setForm, 'nom')} />
              <Field label="Prénom" required maxLength={100} {...bind(form, setForm, 'prenom')} />
            </>
          )}
          <Field label="Adresse e-mail" type="email" required maxLength={150} {...bind(form, setForm, 'email')} />
          {emailChanged && (
            <Field label="Mot de passe actuel (pour changer d’e-mail)" type="password" required autoComplete="current-password" {...bind(form, setForm, 'motDePasseActuel')} />
          )}
          <Message value={profileMessage} />
          <button type="submit" disabled={busy} className={buttonClass}>Enregistrer</button>
        </form>

        <form onSubmit={changePassword} className={cardClass}>
          <h2 className="text-lg font-semibold text-slate-900">Changer mon mot de passe</h2>
          <Field label="Ancien mot de passe" type="password" required autoComplete="current-password" {...bind(passwords, setPasswords, 'motDePasseActuel')} />
          <Field label="Nouveau mot de passe (8 caractères minimum)" type="password" required minLength={8} maxLength={128} autoComplete="new-password" {...bind(passwords, setPasswords, 'nouveauMotDePasse')} />
          <Field label="Confirmation" type="password" required autoComplete="new-password" {...bind(passwords, setPasswords, 'confirmationMotDePasse')} />
          <Message value={passwordMessage} />
          <button type="submit" disabled={busy} className={buttonClass}>Changer le mot de passe</button>
        </form>
      </main>
    </div>
  )
}
