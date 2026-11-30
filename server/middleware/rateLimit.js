import { createHash } from 'node:crypto'
import { PilotError } from '../../src/lib/pilot-server'
export async function rateLimit(payload, request, kind, limit = 15) {
  const hour = new Date().toISOString().slice(0, 13)
  // Deployment must overwrite forwarding headers at its trusted edge.
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'shared-preview'
  const bucket = createHash('sha256').update(`${hour}|${ip}|${kind}`).digest('hex')
  const context = { requestLimit: true }
  const { totalDocs } = await payload.count({ collection: 'request-limits', where: { bucket: { equals: bucket } }, overrideAccess: false, context })
  for (let slot = totalDocs; slot < Math.min(limit, totalDocs + 8); slot++) {
    try {
      await payload.create({ collection: 'request-limits', data: { key: `${bucket}:${slot}`, bucket }, overrideAccess: false, context })
      return
    } catch (error) {
      if (!/unique|valid/i.test(error.message)) throw error
    }
  }
  throw new PilotError('rateLimit', 429)
}
