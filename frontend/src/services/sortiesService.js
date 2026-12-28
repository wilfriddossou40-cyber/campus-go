import { requeteApi } from '@/services/api.js'

function heureApi(heure) {
  const valeur = heure.trim()
  return /^\d{2}:\d{2}$/.test(valeur) ? `${valeur}:00` : valeur
}

export function construirePayloadSortie(donnees) {
  const heureFin = donnees.heureFin?.trim()

  return {
    titre: donnees.titre.trim(),
    description: donnees.description.trim(),
    typeSortie: donnees.typeSortie.trim(),
    lieu: donnees.lieu.trim(),
    dateSortie: `${donnees.dateSortie}T00:00:00.000Z`,
    heureDebut: heureApi(donnees.heureDebut),
    heureFin: heureFin ? heureApi(heureFin) : null,
    nombrePlaces: Number(donnees.nombrePlaces),
    publicConcerne: donnees.publicConcerne.trim(),
    prix: Number(String(donnees.prix).replace(',', '.')),
    dateLimiteReservation: `${donnees.dateLimiteReservation}T23:59:59.000Z`,
  }
}

export function listerSortiesPubliques({ signal } = {}) {
  return requeteApi('/api/sorties', { method: 'GET', signal })
}

export function recupererSortiePublique(id, { signal } = {}) {
  return requeteApi(`/api/sorties/${id}`, { method: 'GET', signal })
}

export function listerMesSorties({ signal } = {}) {
  return requeteApi('/api/sorties/mes-sorties', { method: 'GET', signal })
}

export function creerSortie(donnees) {
  return requeteApi('/api/sorties', {
    method: 'POST',
    body: construirePayloadSortie(donnees),
  })
}

export function modifierSortie(id, donnees) {
  return requeteApi(`/api/sorties/${id}`, {
    method: 'PUT',
    body: construirePayloadSortie(donnees),
  })
}

export function televerserImageCouverture(id, fichier) {
  const formulaire = new FormData()
  formulaire.append('fichier', fichier)
  return requeteApi(`/api/sorties/${id}/image-couverture`, {
    method: 'PUT',
    body: formulaire,
  })
}

export function supprimerImageCouverture(id) {
  return requeteApi(`/api/sorties/${id}/image-couverture`, { method: 'DELETE' })
}

export function publierSortie(id) {
  return requeteApi(`/api/sorties/${id}/publier`, { method: 'POST' })
}

export function annulerSortie(id) {
  return requeteApi(`/api/sorties/${id}/annuler`, { method: 'POST' })
}

export function terminerSortie(id) {
  return requeteApi(`/api/sorties/${id}/terminer`, { method: 'POST' })
}
