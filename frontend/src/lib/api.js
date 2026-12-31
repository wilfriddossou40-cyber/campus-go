import { messageForError } from '@/lib/feedback.js'

function normalizeFieldName(name) {
  return String(name ?? '').replace(/^\$\./, '').replace(/^\w+\./, '').toLowerCase()
}

function createApiError(response, problem) {
  const fieldErrors = {}
  if (problem?.errors && typeof problem.errors === 'object') {
    for (const [name, value] of Object.entries(problem.errors)) {
      const messages = Array.isArray(value) ? value.filter(Boolean) : [value]
      fieldErrors[normalizeFieldName(name)] = messages.map((message) => {
        if (typeof message !== 'string') return 'Vérifiez cette valeur.'
        if (/required/i.test(message)) return 'Ce champ est obligatoire.'
        if (/valid email|valid e-mail/i.test(message)) return 'Saisissez une adresse e-mail valide.'
        if (/between .* characters|at least .* characters/i.test(message)) return 'La longueur saisie n’est pas valide.'
        if (/choisissez une fili/i.test(message)) return 'Choisissez une filière dans la liste proposée.'
        if (/choisissez un niveau/i.test(message)) return 'Choisissez un niveau dans la liste proposée.'
        return 'Vérifiez cette valeur.'
      })
    }
  }

  const error = new Error(messageForError({ status: response.status, problem, fieldErrors }))
  error.status = response.status
  error.problem = problem
  error.fieldErrors = fieldErrors
  return error
}

async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  if (!response.ok) {
    let problem = null
    try {
      problem = await response.json()
    } catch {
      // The shared error mapper uses the status when the API has no JSON body.
    }
    throw createApiError(response, problem)
  }

  if (response.status === 204) return null
  return response.json()
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, {
    method: 'POST',
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }),
  put: (path, body) => request(path, {
    method: 'PUT',
    body: JSON.stringify(body),
  }),
  delete: (path) => request(path, { method: 'DELETE' }),
  upload: async (path, file) => {
    const body = new FormData()
    body.append('image', file)
    const response = await fetch(`/api${path}`, {
      method: 'PUT',
      credentials: 'include',
      body,
    })
    if (!response.ok) {
      let problem = null
      try {
        problem = await response.json()
      } catch { /* Keep the upload error shown above. */ }
      throw createApiError(response, problem)
    }
    return response.json()
  },
};
