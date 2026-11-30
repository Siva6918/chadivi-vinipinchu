import { PilotError } from '../../src/lib/pilot-server'
const eventNames = new Set(['session_start', 'photo_captured', 'ocr_confidence', 'scope_used', 'explain_requested', 'practice_completed', 'recognition_retries', 'provider_fallback', 'helpful_yes_no', 'errors'])
const categories = new Set(['whole', 'underline', 'highlight', 'stt', 'tts', 'ocr', 'explain', 'yes', 'no', 'offline', 'unknown'])
const levels = new Set(['starting', 'letters', 'words', 'paragraph', 'story'])
export async function saveEvents(payload, user, body) {
  if (!Array.isArray(body.events) || body.events.length > 30) throw new PilotError('invalid')
  const accepted = []
  for (const entry of body.events) {
    if (!eventNames.has(entry.event) || typeof entry.id !== 'string' || !/^[a-zA-Z0-9-]{10,80}$/.test(entry.id)) throw new PilotError('invalid')
    const clientId = `${user.id}-${entry.id}`
    const found = await payload.find({ collection: 'pilot-events', where: { clientId: { equals: clientId } }, user, overrideAccess: false, limit: 1 })
    if (!found.docs.length) await payload.create({ collection: 'pilot-events', user, overrideAccess: false, data: {
      clientId, event: entry.event,
      value: Number.isFinite(entry.value) ? Math.max(0, Math.min(10000, entry.value)) : undefined,
      category: categories.has(entry.category) ? entry.category : undefined,
    } })
    accepted.push(entry.id)
  }
  return { accepted }
}
export async function saveResult(payload, user, body) {
  if (!['baseline', 'practice'].includes(body.kind) || !levels.has(body.level) || !Number.isInteger(body.total) || body.total < 1 || body.total > 10000 || !Number.isInteger(body.correct) || body.correct < 0 || body.correct > body.total || typeof body.id !== 'string' || !/^[a-zA-Z0-9-]{10,80}$/.test(body.id)) throw new PilotError('invalid')
  const clientId = `${user.id}-${body.id}`
  const found = await payload.find({ collection: 'reading-results', where: { clientId: { equals: clientId } }, user, overrideAccess: false, limit: 1 })
  if (!found.docs.length) await payload.create({ collection: 'reading-results', user, overrideAccess: false, data: {
    clientId, kind: body.kind, total: body.total, correct: body.correct,
    missed: body.total - body.correct, score: Math.round(body.correct / body.total * 100), level: body.level,
  } })
  return { saved: true }
}
