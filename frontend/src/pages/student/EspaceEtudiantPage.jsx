import Navigate from '@/routes/Navigate.jsx'
import ProtectedRoute from '@/routes/ProtectedRoute.jsx'
import { ROLE_ETUDIANT } from '@/utils/roles.js'

// L'espace étudiant redirige vers la consultation des sorties publiées (#34).
export default function EspaceEtudiantPage() {
  return (
    <ProtectedRoute roleAttendu={ROLE_ETUDIANT}>
      <Navigate to="/sorties" replace />
    </ProtectedRoute>
  )
}
