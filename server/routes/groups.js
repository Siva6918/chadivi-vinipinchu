import { relationshipId } from '../../src/lib/pilot-server'
const order = ['starting', 'letters', 'words', 'paragraph', 'story']
export async function dashboard(payload, user) {
  const groupId = relationshipId(user.group)
  const group = await payload.findByID({ collection: 'pilot-groups', id: groupId, user, overrideAccess: false })
  const learners = await payload.find({ collection: 'users', user, overrideAccess: false, where: { and: [{ group: { equals: groupId } }, { role: { equals: 'learner' } }, { status: { equals: 'active' } }] }, limit: 200, depth: 0 })
  const results = await payload.find({ collection: 'reading-results', user, overrideAccess: false, where: { group: { equals: groupId } }, sort: '-createdAt', limit: 1000, depth: 0 })
  const now = Date.now()
  return { group: { name: group.name, legalReady: Boolean(group.approvedConsentMethod) }, truncated: learners.hasNextPage || results.hasNextPage, learners: learners.docs.map(learner => {
    const history = results.docs.filter(result => relationshipId(result.learner) === learner.id)
    const current = history[0]
    const older = history.find(result => now - new Date(result.createdAt).getTime() >= 14 * 86400000)
    const start = history[history.length - 1]
    const reference = older || start
    const enoughHistory = start && now - new Date(start.createdAt).getTime() >= 14 * 86400000
    const improved = reference && (order.indexOf(current?.level) > order.indexOf(reference.level) || current?.score > reference.score)
    return {
      id: learner.id, name: learner.displayName, level: current?.level || 'not assessed',
      sessions: history.filter(result => result.kind === 'practice' && now - new Date(result.createdAt).getTime() < 7 * 86400000).length,
      score: current?.score ?? null, stuck: Boolean(enoughHistory && !improved),
      lastPractice: current?.createdAt || null,
    }
  }) }
}
