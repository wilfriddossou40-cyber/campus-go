import Navigate from '@/routes/Navigate.jsx'
import ProtectedRoute from '@/routes/ProtectedRoute.jsx'
import { ROLE_ORGANISATEUR } from '@/utils/roles.js'

// L'espace organisateur redirige vers la gestion des sorties (#34).
export default function EspaceOrganisateurPage() {
  return (
    <ProtectedRoute roleAttendu={ROLE_ORGANISATEUR}>
      <Navigate to="/organisateur/sorties" replace />
    </ProtectedRoute>
  )
}
