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
    let message = 'Une erreur est survenue. Réessayez.'
    try {
      const body = await response.json()
      const validationMessages = body.errors
        ? Object.values(body.errors).flat().filter(Boolean).join(' ')
        : ''
      message = body.detail || validationMessages || body.title || message
    } catch {
      // Keep the default message when the API has no JSON error body.
    }
    const error = new Error(message)
    error.status = response.status
    throw error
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
      let message = 'L’image n’a pas pu être envoyée.'
      try {
        const problem = await response.json()
        message = problem.detail || problem.title || message
      } catch { /* Keep the upload error shown above. */ }
      const error = new Error(message)
      error.status = response.status
      throw error
    }
    return response.json()
  },
};
