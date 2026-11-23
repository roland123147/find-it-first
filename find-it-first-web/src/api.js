import { idToken } from './auth.js'

const API_URL = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '')

export async function api(path, { method = 'GET', body, auth = false } = {}) {
  if (!API_URL) {
    throw new Error('The API is not configured. Set VITE_API_URL in .env.local.')
  }

  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = await idToken()
    if (!token) {
      const error = new Error('Your session has expired. Please sign in again.')
      error.status = 401
      throw error
    }
    headers.Authorization = token
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  let data
  if (response.status !== 204) {
    try {
      data = await response.json()
    } catch {
      data = undefined
    }
  }

  if (!response.ok) {
    const error = new Error(
      data?.error || `The request failed (${response.status} ${response.statusText}).`,
    )
    error.status = response.status
    throw error
  }

  return data
}
