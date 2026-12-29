import { toast } from 'sonner'

export const feedbackMessages = {
  networkError: 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.',
  genericError: 'Une erreur est survenue. Réessayez dans un instant.',
  loginFailed: 'Adresse e-mail, matricule ou mot de passe incorrect.',
  sessionExpired: 'Votre session a expiré. Connectez-vous à nouveau.',
  forbidden: 'Vous n’avez pas les droits nécessaires pour effectuer cette action.',
  notFound: 'L’élément demandé est introuvable ou n’est plus disponible.',
  outingMissing: 'Cette sortie est introuvable ou ne vous appartient pas.',
  paymentReferenceMissing: 'Le retour FedaPay ne contient pas de référence de paiement.',
  serverError: 'Le service rencontre un problème. Réessayez dans un instant.',
  paymentUnavailable: 'Le service de paiement est momentanément indisponible. Réessayez plus tard.',
  paymentReturnUrlMissing: 'L’adresse de retour du paiement n’est pas configurée. Redémarrez l’API après avoir vérifié sa configuration.',
  paymentKeyMissing: 'La clé secrète FedaPay Sandbox n’est pas configurée dans l’API.',
  paymentKeyRejected: 'FedaPay a refusé la clé API. Vérifiez que la clé Sandbox correspond bien à l’environnement de test.',
  paymentProviderUnavailable: 'FedaPay n’a pas pu préparer le paiement. Vérifiez la configuration Sandbox puis réessayez.',
  paymentCancellationUnavailable: 'Impossible de vérifier ou d’annuler le paiement auprès de FedaPay. La réservation n’a pas été annulée; réessayez dans un instant.',
  paymentPending: 'Le paiement n’est pas encore confirmé. Consultez vos réservations dans un instant.',
  paymentFailed: 'Le paiement n’a pas été confirmé. Vous pouvez réessayer depuis vos réservations.',
  paymentCancelled: 'Le paiement a été annulé. Votre réservation n’a pas été confirmée.',
  registrationSuccess: 'Votre compte étudiant a été créé. Vous pouvez vous connecter.',
  loginSuccess: 'Connexion réussie.',
  logoutSuccess: 'Vous êtes déconnecté.',
  outingCreated: 'La sortie a été enregistrée en brouillon.',
  outingPublished: 'La sortie a été publiée.',
  outingUpdated: 'Les modifications de la sortie ont été enregistrées.',
  outingCancelled: 'La sortie a été annulée.',
  outingDeleted: 'La sortie a été supprimée.',
  confirmCancelOutingTitle: 'Annuler cette sortie ?',
  confirmCancelOuting: 'La sortie ne sera plus accessible aux étudiants. Les réservations déjà enregistrées seront conservées.',
  confirmDeleteOutingTitle: 'Supprimer cette sortie ?',
  confirmDeleteDraft: 'Ce brouillon sera supprimé définitivement.',
  confirmDeleteCancelledOuting: 'La sortie, ses réservations et ses paiements locaux seront supprimés. Aucun remboursement ne sera déclenché automatiquement.',
  confirmCancelReservationTitle: 'Annuler cette réservation ?',
  confirmCancelReservation: 'La réservation sera annulée et la place libérée. Cette action est irréversible.',
  reservationCreated: 'Votre réservation a été enregistrée.',
  reservationCancelled: 'Votre réservation a été annulée.',
  paymentConfirmed: 'Paiement confirmé. Votre réservation est validée.',
  paymentReceivedAfterCancellation: 'Le paiement a été confirmé après l’annulation de la réservation. Contactez l’organisateur pour régulariser la situation.',
  presenceSetPresent: 'Le participant a été marqué présent.',
  presenceSetAbsent: 'Le participant a été marqué absent.',
  passwordMismatch: 'Les mots de passe ne correspondent pas.',
}

const flashKey = 'campus-go:notification'

export function messageForError(error, fallback = feedbackMessages.genericError, context = '') {
  if (!error || !Number.isInteger(error.status)) {
    return feedbackMessages.networkError
  }

  if (context === 'login' && error.status === 401) return feedbackMessages.loginFailed
  if (error.status === 401) return feedbackMessages.sessionExpired
  if (error.status === 403) return feedbackMessages.forbidden
  if (error.status === 404) return feedbackMessages.notFound
  if (error.status >= 500) {
    if (context === 'payment' || context === 'paymentCancellation') {
      const detail = error.problem?.detail?.toLowerCase() ?? ''
      if (detail.includes('frontendbaseurl')) return feedbackMessages.paymentReturnUrlMissing
      if (detail.includes('clé secrète fedapay')) return feedbackMessages.paymentKeyMissing
      if (detail.includes('requête (401)')) return feedbackMessages.paymentKeyRejected
      if (context === 'paymentCancellation') return feedbackMessages.paymentCancellationUnavailable
      if (error.status === 502 || error.status === 503) return feedbackMessages.paymentProviderUnavailable
    }
    return feedbackMessages.serverError
  }

  const detail = error.problem?.detail?.trim()
  if (error.status === 409 && detail) return detail
  if (error.status === 400 && detail) return detail
  if (error.status === 400 && error.fieldErrors && Object.keys(error.fieldErrors).length > 0) {
    return 'Certains champs sont à corriger. Consultez les indications du formulaire.'
  }

  return fallback
}

export function fieldErrorsFor(error) {
  return error?.fieldErrors ?? {}
}

export function notifySuccess(message) {
  toast.success(message)
}

export function notifyError(error, fallback, context) {
  toast.error(messageForError(error, fallback, context))
}

export function notifyErrorMessage(message) {
  toast.error(message)
}

export function notifyWarning(message) {
  toast.warning(message)
}

export function notifyInfo(message) {
  toast.info(message)
}

export function notifyAfterNavigation(type, message) {
  try {
    window.sessionStorage.setItem(flashKey, JSON.stringify({ type, message }))
  } catch {
    // Navigation should still proceed when storage is unavailable.
  }
}

export function showNavigationNotification() {
  try {
    const value = window.sessionStorage.getItem(flashKey)
    if (!value) return
    window.sessionStorage.removeItem(flashKey)
    const notification = JSON.parse(value)
    if (notification.type === 'error') toast.error(notification.message)
    else if (notification.type === 'warning') toast.warning(notification.message)
    else toast.success(notification.message)
  } catch {
    try {
      window.sessionStorage.removeItem(flashKey)
    } catch {
      // Storage can be unavailable in restricted browser contexts.
    }
  }
}
