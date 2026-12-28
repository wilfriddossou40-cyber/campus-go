import portImage from '../../../maquette/public/image_2.png'
import ouidahImage from '../../../maquette/public/image_3.png'
import conferenceImage from '../../../maquette/public/image_4.png'
import { resoudreUrlApi } from '@/services/api.js'

export const STATUTS_SORTIE = [
  { valeur: 'Brouillon', libelle: 'Brouillon' },
  { valeur: 'Publiee', libelle: 'Publiée' },
  { valeur: 'Complete', libelle: 'Complète' },
  { valeur: 'Terminee', libelle: 'Terminée' },
  { valeur: 'Annulee', libelle: 'Annulée' },
]

const LIBELLES_STATUT = Object.fromEntries(
  STATUTS_SORTIE.map((statut) => [statut.valeur, statut.libelle]),
)

export function libelleStatut(statut) {
  return LIBELLES_STATUT[statut] ?? statut ?? 'Statut inconnu'
}

export function estModifiable(sortie) {
  return ['Brouillon', 'Publiee'].includes(sortie?.statut)
}

export function estPubliable(sortie) {
  return sortie?.statut === 'Brouillon'
}

export function estAnnulable(sortie) {
  return ['Brouillon', 'Publiee', 'Complete'].includes(sortie?.statut)
}

export function estCloturable(sortie) {
  return ['Publiee', 'Complete'].includes(sortie?.statut)
}

function deuxChiffres(valeur) {
  return String(valeur).padStart(2, '0')
}

export function extraireDateIso(valeur) {
  if (typeof valeur !== 'string') {
    return ''
  }
  const correspondance = valeur.match(/^(\d{4}-\d{2}-\d{2})/)
  return correspondance ? correspondance[1] : ''
}

function extraireHeure(valeur) {
  if (typeof valeur !== 'string') {
    return null
  }
  const correspondance = valeur.match(/^(\d{1,2}):(\d{2})/)
  if (!correspondance) {
    return null
  }
  const heures = Number(correspondance[1])
  const minutes = Number(correspondance[2])
  if (heures > 23 || minutes > 59) {
    return null
  }
  return { heures, minutes }
}

export function versDateInput(valeur) {
  return extraireDateIso(valeur)
}

export function versHeureInput(valeur) {
  const heure = extraireHeure(valeur)
  return heure
    ? `${deuxChiffres(heure.heures)}:${deuxChiffres(heure.minutes)}`
    : ''
}

export function formaterDate(valeur, { court = false } = {}) {
  const iso = extraireDateIso(valeur)
  if (!iso) {
    return '—'
  }
  const [annee, mois, jour] = iso.split('-').map(Number)
  const date = new Date(annee, mois - 1, jour)
  return new Intl.DateTimeFormat(
    'fr-FR',
    court
      ? { day: 'numeric', month: 'short', year: 'numeric' }
      : { day: 'numeric', month: 'long', year: 'numeric' },
  ).format(date)
}

export function formaterHeure(valeur) {
  const heure = extraireHeure(valeur)
  if (!heure) {
    return '—'
  }
  return `${deuxChiffres(heure.heures)}h${deuxChiffres(heure.minutes)}`
}

export function formaterPrix(prix) {
  const montant = Number(prix)
  if (!Number.isFinite(montant) || montant <= 0) {
    return 'Gratuit'
  }
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(montant)} FCFA`
}

export function placesDisponiblesSortie(sortie) {
  const valeur = sortie?.placesDisponibles
  return typeof valeur === 'number' && Number.isFinite(valeur)
    ? Math.max(0, Math.trunc(valeur))
    : null
}

export function pourcentageDisponible(sortie) {
  const places = placesDisponiblesSortie(sortie)
  const capacite = Number(sortie?.nombrePlaces)
  if (places === null || !Number.isFinite(capacite) || capacite <= 0) {
    return 0
  }
  return Math.min(100, Math.max(0, Math.round((places / capacite) * 100)))
}

export function normaliserRecherche(texte) {
  return String(texte ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function estDateLimitePassee(sortie) {
  const date = new Date(sortie?.dateLimiteReservation)
  return !Number.isNaN(date.getTime()) && date.getTime() <= Date.now()
}

function instantSortie(sortie, heure) {
  const iso = extraireDateIso(sortie?.dateSortie)
  const morceaux = extraireHeure(heure)
  if (!iso || !morceaux) {
    return null
  }
  const valeur = `${iso}T${deuxChiffres(morceaux.heures)}:${deuxChiffres(morceaux.minutes)}:00Z`
  const instant = Date.parse(valeur)
  return Number.isNaN(instant) ? null : instant
}

export function estDebutSortiePasse(sortie) {
  const debut = instantSortie(sortie, sortie?.heureDebut)
  return debut !== null && debut <= Date.now()
}

export function estFinSortiePassee(sortie) {
  const fin = instantSortie(sortie, sortie?.heureFin ?? sortie?.heureDebut)
  return fin !== null && fin <= Date.now()
}

const VISUEL_PORT = {
  src: portImage,
  alt: 'Étudiants en équipements de sécurité découvrant les installations d’un port.',
}

const VISUEL_OUIDAH = {
  src: ouidahImage,
  alt: 'Étudiants parcourant une rue de Ouidah bordée de maisons et de palmiers.',
}

const VISUEL_CONFERENCE = {
  src: conferenceImage,
  alt: 'Une intervenante s’adresse à des étudiants pendant une conférence en amphithéâtre.',
}

// Utilise l'image de couverture importée par l'organisateur si elle existe ;
// sinon un visuel illustratif issu des maquettes est choisi selon le type ou le titre.
export function visuelSortie(sortie) {
  const imageCouverture =
    typeof sortie?.imageCouverture === 'string'
      ? sortie.imageCouverture.trim()
      : ''
  if (imageCouverture) {
    const titre = typeof sortie?.titre === 'string' ? sortie.titre.trim() : ''
    return {
      src: resoudreUrlApi(imageCouverture),
      alt: titre
        ? `Image de couverture de la sortie ${titre}`
        : 'Image de couverture de la sortie',
    }
  }

  const texte = normaliserRecherche(`${sortie?.typeSortie ?? ''} ${sortie?.titre ?? ''}`)

  if (/(conf|seminaire|congres|cyber)/.test(texte)) {
    return VISUEL_CONFERENCE
  }
  if (/(voyage|excursion|ouidah|etude|terrain|tourisme)/.test(texte)) {
    return VISUEL_OUIDAH
  }
  if (/(visite|port|entreprise|industri|chantier|logistique)/.test(texte)) {
    return VISUEL_PORT
  }

  const visuels = [VISUEL_PORT, VISUEL_OUIDAH, VISUEL_CONFERENCE]
  const identifiant = Math.abs(Number.parseInt(sortie?.id, 10) || 0)
  return visuels[identifiant % visuels.length]
}
