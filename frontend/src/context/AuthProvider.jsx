import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from '@/context/AuthContext.js'
import {
  connecterUtilisateur,
  deconnecterUtilisateur,
  recupererSession,
} from '@/services/authService.js'

export default function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null)
  const [statut, setStatut] = useState('chargement')

  useEffect(() => {
    let actif = true

    const chargerSession = async () => {
      try {
        const session = await recupererSession()
        if (!actif) {
          return
        }
        setUtilisateur(session)
        setStatut(session ? 'authentifie' : 'anonyme')
      } catch {
        if (!actif) {
          return
        }
        setUtilisateur(null)
        setStatut('anonyme')
      }
    }

    chargerSession()

    return () => {
      actif = false
    }
  }, [])

  const connecter = useCallback(async (identifiants) => {
    const session = await connecterUtilisateur(identifiants)
    setUtilisateur(session)
    setStatut('authentifie')
    return session
  }, [])

  const deconnecter = useCallback(async () => {
    await deconnecterUtilisateur()
    setUtilisateur(null)
    setStatut('anonyme')
  }, [])

  const valeur = useMemo(
    () => ({ utilisateur, statut, connecter, deconnecter }),
    [connecter, deconnecter, statut, utilisateur],
  )

  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>
}
