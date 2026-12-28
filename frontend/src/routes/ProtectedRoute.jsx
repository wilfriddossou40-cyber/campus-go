import { LoaderCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext.js'
import Navigate from '@/routes/Navigate.jsx'
import { destinationSelonRole } from '@/utils/roles.js'

function ChargementSession() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-svh flex-col items-center justify-center gap-3 bg-campus-slate-50 px-5 text-center text-sm font-medium text-slate-600"
    >
      <LoaderCircle
        aria-hidden="true"
        size={26}
        className="animate-spin text-campus-teal-700 motion-reduce:animate-none"
      />
      <span>Vérification de votre session…</span>
    </div>
  )
}

export default function ProtectedRoute({ roleAttendu, children }) {
  const { statut, utilisateur } = useAuth()

  if (statut === 'chargement') {
    return <ChargementSession />
  }

  if (statut !== 'authentifie' || !utilisateur) {
    return <Navigate to="/connexion" replace />
  }

  if (roleAttendu && utilisateur.role !== roleAttendu) {
    return <Navigate to={destinationSelonRole(utilisateur.role)} replace />
  }

  return children
}
