import 'server-only'
import { PilotError } from './pilot-server'

// Unique durable reservation keys avoid process-local counters and fail closed.
// Reservations are never refunded: retries cannot increase the allowed budget.
async function slot(payload: any, user: any, prefix: string, max: number) {
  if (!max) throw new PilotError('limit', 429)
  const context = { reserveBudget: true }
  const existing = await payload.count({ collection: 'budget-reservations', where: { key: { contains: `${prefix}:` } }, user, overrideAccess: false, context })
  for (let i = existing.totalDocs; i < Math.min(max, existing.totalDocs + 12); i++) {
    try {
      await payload.create({ collection: 'budget-reservations', data: { key: `${prefix}:${i}`, learner: user.id, day: new Date().toISOString().slice(0, 10) }, user, overrideAccess: false, context })
      return
    } catch (error: any) {
      if (!String(error?.message).includes('unique') && !String(error?.message).includes('valid')) throw error
    }
  }
  throw new PilotError('limit', 429)
}
export async function reserveProvider(payload: any, user: any, kind: string) {
  const controls = await payload.findGlobal({ slug: 'pilot-controls', overrideAccess: false, user, context: { providerControl: true } })
  if (controls.killSwitch || controls[kind] === false) throw new PilotError('disabled', 503)
  const day = new Date().toISOString().slice(0, 10)
  const limit = kind === 'ocr' ? controls.dailyPhotoLimit : kind === 'explain' ? controls.dailyExplanationLimit : Math.floor((controls.dailySpeechMinutes ?? 10) * 2)
  await slot(payload, user, `user-${user.id}-${day}-${kind}`, limit ?? 5)
  const fundedRequests = Math.floor((controls.globalDailyBudgetPaise ?? 30000) / (controls.maxRequestPaise ?? 100))
  await slot(payload, user, `global-${day}`, Math.min(controls.globalDailyRequests ?? 300, fundedRequests))
}
