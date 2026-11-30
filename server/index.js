import { randomBytes } from 'node:crypto'
import { appAuth } from '../src/lib/app-auth'
import { getPayloadClient } from '../src/lib/payload'
import { assertOrigin, cleanText, failure, jsonBody, PilotError, session } from '../src/lib/pilot-server'
import { reserveProvider } from '../src/lib/provider-budget'
import { rateLimit } from './middleware/rateLimit'
import { enroll, findGroup, approvalCode } from './routes/consent'
import { saveEvents, saveResult } from './routes/events'
import { dashboard } from './routes/groups'
import { transcribe } from './routes/stt'
import { synthesize } from './routes/tts'
import { scanPage } from './routes/ocr'
import { explainDocument } from './routes/explain'
import { assistantReply } from './routes/assistant'

const noStore = { 'Cache-Control': 'private, no-store' }
const response = value => Response.json(value, { headers: noStore })
const locales = new Set(['te-IN', 'hi-IN', 'en-IN'])
export async function handle(request, context) {
  try {
    const { action } = await context.params
    if (request.method === 'GET') {
      if (action === 'health') return response({ ok: true, version: 'pilot-1', time: new Date().toISOString() })
      if (action === 'capabilities') return response({ ocr: Boolean(process.env.DOCUMENT_AI_URL && process.env.SARVAM_API_KEY), assistant: Boolean(process.env.APP_OPENAI_API_KEY) })
      if (action === 'session') {
        const user = await appAuth.current()
        if (!user || user.status !== 'active') return response({ user: null })
        const payload = await getPayloadClient()
        const result = user.role === 'learner' ? await payload.find({ collection: 'reading-results', where: { kind: { equals: 'baseline' } }, user, overrideAccess: false, limit: 1 }) : { docs: [] }
        return response({ user: { id: user.id, name: user.displayName, role: user.role }, baseline: Boolean(result.docs[0]) })
      }
      if (action === 'dashboard') { const { user, payload } = await session('volunteer'); return response(await dashboard(payload, user)) }
      if (action === 'progress') {
        const { user, payload } = await session('learner')
        const records = await payload.find({ collection: 'reading-results', user, overrideAccess: false, sort: '-createdAt', limit: 100, depth: 0 })
        return response({ records: records.docs.map(item => ({ id: item.clientId?.slice(String(user.id).length + 1) || item.id, date: item.createdAt, title: item.kind === 'baseline' ? 'Starting reading check' : 'Reading practice', ...Object.fromEntries(['total', 'correct', 'score', 'level'].map(key => [key, item[key]])) })) })
      }
      throw new PilotError('notFound', 404)
    }
    assertOrigin(request)
    if (action === 'logout') { await appAuth.logout(); return response({ ok: true }) }
    if (action === 'group') {
      const payload = await getPayloadClient()
      await rateLimit(payload, request, 'group', 20)
      const body = await jsonBody(request)
      const group = await findGroup(payload, body.code)
      return response({ group: { name: group.name, legalReady: Boolean(group.approvedConsentMethod) } })
    }
    if (action === 'enroll') return response(await enroll(request, await jsonBody(request)))
    if (action === 'login') {
      const payload = await getPayloadClient()
      await rateLimit(payload, request, 'login', 10)
      const body = await jsonBody(request)
      try {
        const user = await appAuth.login(cleanText(body.code, 80), cleanText(body.pin, 100))
        if (user.role !== 'volunteer' || user.status !== 'active') { await appAuth.logout(); throw new Error('role') }
        return response({ ok: true })
      } catch { throw new PilotError('invalidLogin', 401) }
    }
    const { user, payload } = await session()
    await rateLimit(payload, request, `user-${user.id}`, 300)
    if (action === 'approval') {
      if (user.role !== 'volunteer') throw new PilotError('signedOut', 403)
      return response(await approvalCode(payload, user, await jsonBody(request)))
    }
    if (user.role !== 'learner') throw new PilotError('signedOut', 403)
    if (action === 'delete') {
      const body = await jsonBody(request)
      if (body.confirm !== true) throw new PilotError('confirmDelete')
      // Freeze access before queuing. Durable job is retryable if interrupted.
      await payload.update({ collection: 'users', id: user.id, user, overrideAccess: false, context: { pilotActivation: true }, data: { status: 'withdrawing' } })
      const job = await payload.jobs.queue({ task: 'eraseLearner', input: { learnerId: user.id }, overrideAccess: true })
      await payload.jobs.run({ where: { id: { equals: job.id } }, overrideAccess: true })
      const remaining = await payload.find({ collection: 'users', where: { id: { equals: user.id } }, user, overrideAccess: false, limit: 1 })
      await appAuth.logout()
      return response({ deleted: !remaining.docs.length, queued: true })
    }
    if (action === 'events') return response(await saveEvents(payload, user, await jsonBody(request)))
    if (action === 'result') return response(await saveResult(payload, user, await jsonBody(request)))
    if (action === 'reminder') {
      const body = await jsonBody(request)
      const clientId = `${user.id}-${cleanText(body.id, 80)}`
      if (!Number.isFinite(Date.parse(body.date))) throw new PilotError('invalid')
      const found = await payload.find({ collection: 'pilot-reminders', user, overrideAccess: false, where: { clientId: { equals: clientId } }, limit: 1 })
      if (!found.docs.length) await payload.create({ collection: 'pilot-reminders', user, overrideAccess: false, data: { clientId, text: cleanText(body.text, 300), dueAt: body.date } })
      return response({ saved: true })
    }
    if (action === 'assistant') {
      const body = await jsonBody(request, 5000)
      if (!locales.has(body.locale)) throw new PilotError('invalid')
      const text = cleanText(body.text, 1200)
      if (!process.env.APP_OPENAI_API_KEY) return response({ available: false })
      await reserveProvider(payload, user, 'explain')
      return response(await assistantReply(text, body.locale, body.hasPage === true))
    }
    if (!['stt', 'tts', 'ocr', 'explain'].includes(action)) throw new PilotError('notFound', 404)
    if (action === 'stt') {
      if (Number(request.headers.get('content-length') || 0) > 1200000) throw new PilotError('tooLarge', 413)
      const input = await request.formData()
      const file = input.get('file'), locale = input.get('language_code')
      if (!(file instanceof File) || file.size > 1000000 || !['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4'].includes(file.type.split(';')[0]) || !locales.has(locale)) throw new PilotError('invalid')
      await reserveProvider(payload, user, action)
      const form = new FormData()
      form.set('file', file); form.set('language_code', locale); form.set('model', 'saarika:v2.5')
      return response(await transcribe(form))
    }
    const body = await jsonBody(request, action === 'ocr' ? 1500000 : 25000)
    if (!locales.has(body.locale)) throw new PilotError('invalid')
    if (action === 'tts') {
      const text = cleanText(body.text, 240)
      await reserveProvider(payload, user, action)
      return response(await synthesize(text, body.locale))
    }
    if (action === 'ocr') {
      if (typeof body.image !== 'string' || !/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(body.image)) throw new PilotError('invalid')
      await reserveProvider(payload, user, action)
      return response(await scanPage(body.image, body.locale))
    }
    const text = cleanText(body.text, 6000)
    await reserveProvider(payload, user, action)
    return response(await explainDocument({ text, locale: body.locale }))
  } catch (error) { return failure(error) }
}
