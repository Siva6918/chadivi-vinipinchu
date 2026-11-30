import { randomBytes, createHash } from 'node:crypto'
import { getPayloadClient } from '../../src/lib/payload'
import { appAuth } from '../../src/lib/app-auth'
import { cleanText, PilotError, relationshipId } from '../../src/lib/pilot-server'
import { rateLimit } from '../middleware/rateLimit'

const context = { pilotEnrollment: true }
export async function findGroup(payload, code) {
  // Code-free public enrollment uses the sole active group. Never guess which
  // teacher should receive records when several groups are active.
  const where = code ? { and: [{ code: { equals: cleanText(code, 12) } }, { active: { equals: true } }] } : { active: { equals: true } }
  const result = await payload.find({ collection: 'pilot-groups', overrideAccess: false, context, where, limit: code ? 1 : 2, depth: 0 })
  if (!code && result.totalDocs !== 1) throw new PilotError('error', 503)
  if (!result.docs[0]) throw new PilotError('invalidPilot', 404)
  return result.docs[0]
}
export async function enroll(request, body) {
  const payload = await getPayloadClient()
  await rateLimit(payload, request, 'enroll', 5)
  const group = await findGroup(payload, body.code)
  if (!['te', 'hi', 'en'].includes(body.language) || !['under-13', '13-17', '18+'].includes(body.ageBand) || body.agreed !== true) throw new PilotError('consentRequired')
  const guardianName = cleanText(body.guardianName, 80)
  const displayName = cleanText(body.displayName, 60)
  let approval
  if (body.ageBand !== '18+') {
    if (!group.approvedConsentMethod) throw new PilotError('guardianBlocked', 403)
    const tokenHash = createHash('sha256').update(cleanText(body.approval, 100)).digest('hex')
    const result = await payload.find({ collection: 'guardian-approvals', where: { and: [{ tokenHash: { equals: tokenHash } }, { group: { equals: group.id } }, { expiresAt: { greater_than: new Date().toISOString() } }, { learner: { exists: false } }] }, overrideAccess: false, context, limit: 1 })
    approval = result.docs[0]
    if (!approval) throw new PilotError('guardianBlocked', 403)
    // Claim is unique across processes; failed registrations consume approval.
    try { await payload.create({ collection: 'request-limits', data: { key: `approval-${approval.id}`, bucket: 'approval' }, overrideAccess: false, context: { requestLimit: true } }) }
    catch { throw new PilotError('guardianBlocked', 403) }
  }
  const password = randomBytes(32).toString('base64url')
  const username = `learner-${randomBytes(12).toString('hex')}`
  const learner = await payload.create({ collection: 'users', overrideAccess: false, context, data: { username, password, displayName, role: 'learner', status: 'pending', group: group.id } })
  try {
    await payload.create({ collection: 'pilot-consents', overrideAccess: false, context, data: {
      learner: learner.id, group: group.id, guardianName, ageBand: body.ageBand,
      language: body.language, purpose: 'Reading assistance and pilot learning evaluation',
      version: '2026-01', method: body.ageBand === '18+' ? 'adult-self-consent' : group.approvedConsentMethod,
      agreedAt: new Date().toISOString(),
    } })
    await payload.update({ collection: 'users', id: learner.id, overrideAccess: false, context: { pilotActivation: true }, data: { status: 'active' } })
    if (approval) await payload.update({ collection: 'guardian-approvals', id: approval.id, overrideAccess: false, context: { pilotActivation: true }, data: { learner: learner.id } })
    await appAuth.login(username, password)
    return { learner: { id: learner.id, displayName, group: group.name } }
  } catch (error) {
    await payload.delete({ collection: 'users', id: learner.id, overrideAccess: false, context: { eraseLearner: true } })
    throw error
  }
}
export async function approvalCode(payload, user, body) {
  if (body.witnessed !== true) throw new PilotError('guardianBlocked')
  const group = await payload.findByID({ collection: 'pilot-groups', id: relationshipId(user.group), user, overrideAccess: false })
  if (!group.approvedConsentMethod) throw new PilotError('guardianBlocked')
  const token = randomBytes(12).toString('hex')
  await payload.create({ collection: 'guardian-approvals', user, overrideAccess: false, data: {
    group: group.id, tokenHash: createHash('sha256').update(token).digest('hex'), witness: user.id,
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  } })
  return { token, expiresIn: 3600 }
}
