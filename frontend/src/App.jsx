import { useEffect, useState } from 'react'
import ProfilePage from '@/pages/ProfilePage.jsx'
import HomePage from '@/pages/public/HomePage.jsx'
import { OrganizerDashboardPage, OrganizerOutingFormPage, OrganizerOutingsPage, OrganizerParticipantsPage } from '@/pages/OrganizerPages.jsx'
import { api } from '@/lib/api.js'
import {
  LoginPage,
  OutingDetailPage,
  OutingsPage,
  PaiementsPage,
  PaiementRetourPage,
  ReservationsPage,
  SignupPage,
} from '@/pages/StudentPages.jsx'

function StudentAccess({ children }) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    api.get('/auth/moi')
      .then((user) => {
        if (user.role !== 'Etudiant') {
          window.location.replace(user.role === 'Organisateur' ? '/organisateur' : '/')
          return
        }
        setReady(true)
      })
      .catch(() => {
        const requestedPage = window.location.pathname + window.location.search
        window.location.replace(`/connexion?retour=${encodeURIComponent(requestedPage)}`)
      })
  }, [])

  if (!ready) return <main className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-600">Vérification de votre session…</main>
  return children
}

export default function App() {
  const path = window.location.pathname
  if (path === '/connexion') return <LoginPage />
  if (path === '/inscription') return <SignupPage />
  if (path === '/profil') return <ProfilePage role="Etudiant" />
  if (path === '/organisateur/profil') return <ProfilePage role="Organisateur" />
  if (path === '/sorties') return <StudentAccess><OutingsPage /></StudentAccess>
  if (path === '/reservations') return <ReservationsPage />
  if (path === '/paiements') return <PaiementsPage />
  if (path === '/paiement/retour') return <PaiementRetourPage />
  if (path === '/organisateur') return <OrganizerDashboardPage />
  if (path === '/organisateur/sorties') return <OrganizerOutingsPage />
  const participantsMatch = path.match(/^\/organisateur\/sorties\/(\d+)\/participants$/)
  if (participantsMatch) return <OrganizerParticipantsPage id={participantsMatch[1]} />
  if (path === '/organisateur/sorties/nouveau') return <OrganizerOutingFormPage />
  const outingMatch = path.match(/^\/sorties\/(\d+)$/)
  if (outingMatch) return <StudentAccess><OutingDetailPage id={outingMatch[1]} /></StudentAccess>
  const editMatch = path.match(/^\/organisateur\/sorties\/(\d+)\/modifier$/)
  if (editMatch) return <OrganizerOutingFormPage id={editMatch[1]} />
  return <HomePage />
}
