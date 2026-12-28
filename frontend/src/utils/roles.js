export const ROLE_ETUDIANT = 'Etudiant'
export const ROLE_ORGANISATEUR = 'Organisateur'

export function destinationSelonRole(role) {
  if (role === ROLE_ETUDIANT) {
    return '/etudiant'
  }
  if (role === ROLE_ORGANISATEUR) {
    return '/organisateur'
  }
  return '/'
}

export function libelleRole(role) {
  if (role === ROLE_ETUDIANT) {
    return 'Étudiant'
  }
  if (role === ROLE_ORGANISATEUR) {
    return 'Organisateur'
  }
  return 'Utilisateur'
}
