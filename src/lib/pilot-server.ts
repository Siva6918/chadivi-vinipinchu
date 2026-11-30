import 'server-only'
import { appAuth } from './app-auth'
import { getPayloadClient } from './payload'

export class PilotError extends Error {
  constructor(public code: string, public status = 400) { super(code) }
}
export const relationshipId = (value: any) => typeof value === 'object' ? value?.id : value
export function assertOrigin(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host')
  if (!origin || new URL(origin).host !== host) throw new PilotError('origin', 403)
}
export async function session(role?: string) {
  const user = await appAuth.current()
  if (!user || (role && (user as any).role !== role)) throw new PilotError('signedOut', 401)
  if ((user as any).status !== 'active') throw new PilotError('consentRequired', 403)
  return { user, payload: await getPayloadClient() }
}
export const cleanText = (value: unknown, max: number) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new PilotError('invalid')
  return value.trim()
}
export function failure(error: unknown) {
  const known = error instanceof PilotError
  // Never log request text, provider responses, photos, audio, or credentials.
  console.error(JSON.stringify({ event: 'pilot_error', code: known ? error.code : 'internal', time: new Date().toISOString() }))
  return Response.json({ error: known ? error.code : 'error' }, { status: known ? error.status : 500, headers: { 'Cache-Control': 'private, no-store' } })
}
export async function jsonBody(request: Request, max = 20000) {
  if (Number(request.headers.get('content-length') || 0) > max) throw new PilotError('tooLarge', 413)
  const text = await request.text()
  if (text.length > max) throw new PilotError('tooLarge', 413)
  try { return JSON.parse(text) } catch { throw new PilotError('invalid') }
}
