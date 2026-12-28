import { ApiError, requeteApi } from '@/services/api.js'

export async function inscrireEtudiant(donnees) {
  return requeteApi('/api/etudiants/inscription', {
    method: 'POST',
    body: {
      nom: donnees.nom,
      prenom: donnees.prenom,
      matricule: donnees.matricule,
      email: donnees.email,
      filiere: donnees.filiere,
      niveau: donnees.niveau,
      motDePasse: donnees.motDePasse,
    },
  })
}

export async function connecterUtilisateur(identifiants) {
  return requeteApi('/api/auth/connexion', {
    method: 'POST',
    body: {
      identifiant: identifiants.identifiant,
      motDePasse: identifiants.motDePasse,
    },
  })
}

export async function recupererSession() {
  try {
    return await requeteApi('/api/auth/moi', { method: 'GET' })
  } catch (erreur) {
    if (erreur instanceof ApiError && erreur.status === 401) {
      return null
    }
    throw erreur
  }
}

export async function deconnecterUtilisateur() {
  return requeteApi('/api/auth/deconnexion', { method: 'POST' })
}
