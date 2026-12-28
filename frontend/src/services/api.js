const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

export function resoudreUrlApi(chemin) {
  if (typeof chemin !== 'string' || !chemin.trim()) {
    return ''
  }
  const valeur = chemin.trim()
  if (/^(?:https?:|data:|blob:)/i.test(valeur)) {
    return valeur
  }
  const cheminNormalise = valeur.startsWith('/') ? valeur : `/${valeur}`
  return API_BASE_URL ? `${API_BASE_URL}${cheminNormalise}` : cheminNormalise
}

export class ApiError extends Error {
  constructor({ status, problem, message }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
  }
}

async function lireCorpsReponse(response) {
  const typeContenu = response.headers.get('content-type') ?? ''

  if (typeContenu.includes('application/problem+json') || typeContenu.includes('application/json')) {
    try {
      return await response.json()
    } catch {
      return null
    }
  }

  if (response.status === 204) {
    return null
  }

  try {
    const texte = await response.text()
    return texte || null
  } catch {
    return null
  }
}

export async function requeteApi(chemin, options = {}) {
  const { method = 'GET', body, headers, signal } = options
  const entetes = new Headers(headers)

  if (!entetes.has('Accept')) {
    entetes.set('Accept', 'application/json')
  }

  let corps
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    corps = body
  } else if (body !== undefined && body !== null) {
    entetes.set('Content-Type', 'application/json')
    corps = JSON.stringify(body)
  }

  const reponse = await fetch(`${API_BASE_URL}${chemin}`, {
    method,
    body: corps,
    headers: entetes,
    credentials: 'include',
    signal,
  })

  const contenu = await lireCorpsReponse(reponse)

  if (!reponse.ok) {
    const problem = contenu && typeof contenu === 'object' ? contenu : null
    const message =
      problem?.detail ||
      problem?.title ||
      `La requête a échoué avec le statut ${reponse.status}.`

    throw new ApiError({
      status: reponse.status,
      problem,
      message,
    })
  }

  return contenu
}
