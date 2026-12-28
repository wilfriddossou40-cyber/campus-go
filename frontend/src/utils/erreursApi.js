import { ApiError } from '@/services/api.js'

const CORRESPONDANCE_CHAMPS = {
  nom: 'nom',
  prenom: 'prenom',
  matricule: 'matricule',
  email: 'email',
  filiere: 'filiere',
  niveau: 'niveau',
  motdepasse: 'motDePasse',
  identifiant: 'identifiant',
  titre: 'titre',
  description: 'description',
  typesortie: 'typeSortie',
  lieu: 'lieu',
  datesortie: 'dateSortie',
  heuredebut: 'heureDebut',
  heurefin: 'heureFin',
  nombreplaces: 'nombrePlaces',
  publicconcerne: 'publicConcerne',
  prix: 'prix',
  datelimitereservation: 'dateLimiteReservation',
  fichier: 'imageCouverture',
  imagecouverture: 'imageCouverture',
}

function nettoyerTexte(valeur) {
  return typeof valeur === 'string' ? valeur.trim() : ''
}

export function extraireErreursChamps(erreur) {
  if (!(erreur instanceof ApiError) || !erreur.problem?.errors) {
    return {}
  }

  const erreurs = erreur.problem.errors
  if (typeof erreurs !== 'object') {
    return {}
  }

  const resultat = {}
  for (const [cle, valeur] of Object.entries(erreurs)) {
    const champ = CORRESPONDANCE_CHAMPS[cle.toLowerCase()]
    const message = Array.isArray(valeur) ? valeur[0] : valeur
    if (champ && typeof message === 'string' && message.trim()) {
      resultat[champ] = message.trim()
    }
  }

  return resultat
}

export function extraireMessageApi(erreur, messageParDefaut) {
  if (!(erreur instanceof ApiError)) {
    return 'Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.'
  }

  if (erreur.status >= 500) {
    return 'Une erreur interne est survenue. Veuillez réessayer plus tard.'
  }

  const titre = nettoyerTexte(erreur.problem?.title)
  const detail = nettoyerTexte(erreur.problem?.detail)

  if (erreur.status === 409) {
    return "Un compte existe déjà avec cet e-mail ou ce matricule. Connectez-vous ou utilisez des informations différentes."
  }

  if (erreur.status === 401) {
    return detail || "L'identifiant ou le mot de passe est incorrect."
  }

  if (erreur.status === 400) {
    if (detail) {
      return detail
    }
    if (titre && titre !== 'One or more validation errors occurred.') {
      return titre
    }
    return messageParDefaut
  }

  return detail || titre || messageParDefaut
}

// Variante pour les sorties : les conflits 409 renvoient leur propre detail
// (capacité, publication, annulation…) au lieu du message de doublon de compte.
export function extraireMessageProbleme(erreur, messageParDefaut) {
  if (!(erreur instanceof ApiError)) {
    return 'Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.'
  }

  if (erreur.status >= 500) {
    return 'Une erreur interne est survenue. Veuillez réessayer plus tard.'
  }

  const titre = nettoyerTexte(erreur.problem?.title)
  const detail = nettoyerTexte(erreur.problem?.detail)

  if (erreur.status === 401) {
    return detail || 'Votre session a expiré. Veuillez vous reconnecter.'
  }

  if (erreur.status === 403) {
    return "Vous n'avez pas les autorisations nécessaires pour effectuer cette action."
  }

  if (erreur.status === 404) {
    return detail || "L'élément demandé est introuvable."
  }

  if (erreur.status === 409) {
    return detail || titre || messageParDefaut
  }

  if (detail) {
    return detail
  }

  if (titre && titre !== 'One or more validation errors occurred.') {
    return titre
  }

  return messageParDefaut
}
