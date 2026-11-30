import { api } from './client'
let cached, expires = 0
export async function capabilities() {
  if (!cached || Date.now() > expires) {
    expires = Date.now() + 30000
    cached = api('capabilities', undefined, { timeout: 1200 }).catch(() => ({ ocr: true, assistant: true }))
  }
  return cached
}
