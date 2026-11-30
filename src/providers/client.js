import { settings, isPilot } from '../config/settings'
import { event } from '../utils/analytics'
export async function api(action, body, { signal, timeout = settings.timeout } = {}) {
  const abort = new AbortController()
  const cancel = () => abort.abort()
  signal?.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(cancel, timeout)
  try {
    const response = await fetch(`/api/pilot/${action}`, {
      method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: body instanceof FormData || body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
      signal: abort.signal,
    })
    const data = await response.json()
    if (!response.ok) { const error = new Error(data.error || 'error'); error.code = data.error; throw error }
    return data
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel) }
}
export function fallback(kind, error) {
  if (['limit', 'disabled', 'signedOut', 'consentRequired'].includes(error.code)) {
    window.dispatchEvent(new CustomEvent('pilot-notice', { detail: error.code }))
    throw error
  }
  event('provider_fallback', { category: kind })
  window.dispatchEvent(new CustomEvent('pilot-notice', { detail: 'fallback' }))
}
export const cloudAvailable = () => isPilot() && navigator.onLine
