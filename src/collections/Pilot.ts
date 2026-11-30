import type { Access, CollectionConfig, Field, FieldAccess } from 'payload'

export const admin: Access = ({ req }) => req.user?.collection === 'admins'
const adminField: FieldAccess = ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.pilotActivation)
const systemField: FieldAccess = ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.pilotEnrollment)
const member: Access = ({ req }) => req.user?.collection === 'users'
const idOf = (value: any) => typeof value === 'object' ? value?.id : value
const ownerAccess: Access = ({ req }) => {
  if (req.user?.collection === 'admins') return true
  if (req.user?.collection !== 'users') return false
  const user = req.user as any
  return { [user.role === 'volunteer' ? 'group' : 'learner']: { equals: user.role === 'volunteer' ? idOf(user.group) : user.id } }
}
const learnerField: Field = { name: 'learner', type: 'relationship', relationTo: 'users', required: true, index: true, access: { update: () => false } }
const groupField: Field = { name: 'group', type: 'relationship', relationTo: 'pilot-groups', required: true, index: true, access: { update: () => false } }
const owned = (slug: string, fields: Field[]): CollectionConfig => ({
  slug, admin: { group: 'Pilot records' }, timestamps: true,
  access: { create: member, read: ownerAccess, update: admin, delete: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.eraseLearner) },
  hooks: { beforeValidate: [async ({ data, req, operation }) => {
    if (operation === 'create' && req.user?.collection === 'users') {
      const user = req.user as any
      if (user.role !== 'learner' || user.status !== 'active') throw new Error('Active learner consent required.')
      data!.learner = user.id; data!.group = idOf(user.group)
    }
    if (slug === 'reading-results' && data) {
      if (!Number.isInteger(data.total) || !Number.isInteger(data.correct) || data.correct > data.total) throw new Error('Invalid reading counts.')
      data.missed = data.total - data.correct
      data.score = Math.round(data.correct / data.total * 100)
    }
    return data
  }] },
  fields: [learnerField, groupField, ...fields],
})

export const PilotGroups: CollectionConfig = {
  slug: 'pilot-groups', admin: { group: 'Pilot setup', useAsTitle: 'name' },
  access: {
    create: admin, update: admin, delete: admin,
    read: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.pilotEnrollment)
      ? true : req.user?.collection === 'users' ? { id: { equals: idOf((req.user as any).group) } } : false,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'code', type: 'text', required: true, unique: true, index: true, maxLength: 12 },
    { name: 'active', type: 'checkbox', defaultValue: true },
    { name: 'approvedConsentMethod', type: 'text', admin: { description: 'Legal-advisor-approved verification protocol reference. Blank blocks all minor enrollment.' } },
  ],
}
export const Users: CollectionConfig = {
  slug: 'users', admin: { group: 'Pilot setup', useAsTitle: 'username' },
  auth: {
    loginWithUsername: { allowEmailLogin: false, requireEmail: false },
    maxLoginAttempts: 5, lockTime: 15 * 60 * 1000, tokenExpiration: 7 * 86400,
    cookies: { sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' },
  },
  access: {
    admin: () => false,
    create: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.pilotEnrollment),
    read: ({ req }) => {
      if (req.user?.collection === 'admins' || req.context.pilotEnrollment) return true
      if (req.user?.collection !== 'users') return false
      const volunteer = (req.user as any).role === 'volunteer'
      return { [volunteer ? 'group' : 'id']: { equals: volunteer ? idOf((req.user as any).group) : req.user.id } }
    },
    update: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.pilotActivation),
    delete: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.eraseLearner),
  },
  hooks: { beforeDelete: [async ({ id, req }) => {
    for (const collection of ['reading-results', 'pilot-events', 'pilot-reminders', 'pilot-consents', 'budget-reservations'] as const) {
      await req.payload.delete({ collection, where: { learner: { equals: id } }, overrideAccess: true, req })
    }
    await req.payload.delete({ collection: 'guardian-approvals', where: { learner: { equals: id } }, overrideAccess: true, req })
  }], beforeValidate: [({ data, req, operation }) => {
    if (operation === 'create' && req.user?.collection !== 'admins' && req.context.pilotEnrollment) {
      data!.role = 'learner'; data!.status = 'pending'
    }
    return data
  }] },
  fields: [
    { name: 'displayName', type: 'text', maxLength: 60, required: true },
    { name: 'role', type: 'select', options: ['learner', 'volunteer'], defaultValue: 'learner', required: true, saveToJWT: true, access: { create: systemField, update: adminField } },
    { ...groupField, saveToJWT: true, access: { create: systemField, update: adminField } },
    { name: 'status', type: 'select', options: ['pending', 'active', 'withdrawing'], defaultValue: 'pending', saveToJWT: true, access: { create: systemField, update: adminField } },
  ],
}
export const Consents: CollectionConfig = {
  ...owned('pilot-consents', [
    { name: 'guardianName', type: 'text', required: true, maxLength: 80 },
    { name: 'ageBand', type: 'select', options: ['under-13', '13-17', '18+'], required: true },
    { name: 'language', type: 'select', options: ['te', 'hi', 'en'], required: true },
    { name: 'purpose', type: 'text', required: true },
    { name: 'version', type: 'text', required: true },
    { name: 'method', type: 'text', required: true },
    { name: 'agreedAt', type: 'date', required: true },
  ]),
  access: {
    create: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.pilotEnrollment),
    read: ownerAccess, update: () => false, delete: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.eraseLearner),
  },
  hooks: { beforeValidate: [({ data, req }) => {
    if (req.user?.collection !== 'admins' && !req.context.pilotEnrollment) throw new Error('Consent must use the enrollment flow.')
    return data
  }] },
}
export const Results = owned('reading-results', [
  { name: 'clientId', type: 'text', required: true, unique: true },
  { name: 'kind', type: 'select', options: ['baseline', 'practice'], required: true },
  { name: 'score', type: 'number', min: 0, max: 100, required: true },
  { name: 'total', type: 'number', min: 1, max: 10000, required: true },
  { name: 'correct', type: 'number', min: 0, max: 10000, required: true },
  { name: 'missed', type: 'number', min: 0, max: 10000, required: true },
  { name: 'level', type: 'select', options: ['starting', 'letters', 'words', 'paragraph', 'story'], required: true },
])
export const Events = owned('pilot-events', [
  { name: 'clientId', type: 'text', required: true, unique: true },
  { name: 'event', type: 'select', required: true, options: ['session_start', 'photo_captured', 'ocr_confidence', 'scope_used', 'explain_requested', 'practice_completed', 'recognition_retries', 'provider_fallback', 'helpful_yes_no', 'errors'] },
  { name: 'value', type: 'number', min: 0, max: 10000 },
  { name: 'category', type: 'select', options: ['whole', 'underline', 'highlight', 'stt', 'tts', 'ocr', 'explain', 'yes', 'no', 'offline', 'unknown'] },
])
export const PilotReminders = owned('pilot-reminders', [
  { name: 'clientId', type: 'text', required: true, unique: true },
  { name: 'text', type: 'text', required: true, maxLength: 300 },
  { name: 'dueAt', type: 'date', required: true },
])
export const Reservations: CollectionConfig = {
  slug: 'budget-reservations', admin: { group: 'Pilot operations' },
  access: {
    create: ({ req }) => req.user?.collection === 'users' && Boolean(req.context.reserveBudget),
    read: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.reserveBudget),
    update: () => false, delete: admin,
  },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true },
    { name: 'learner', type: 'relationship', relationTo: 'users', required: true },
    { name: 'day', type: 'text', index: true, required: true },
  ],
}
export const Approvals: CollectionConfig = {
  slug: 'guardian-approvals', admin: { group: 'Pilot operations' },
  access: {
    create: ({ req }) => req.user?.collection === 'admins' || (req.user?.collection === 'users' && (req.user as any).role === 'volunteer'),
    read: ({ req }) => req.context.pilotEnrollment ? true : ownerAccess({ req } as any),
    update: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.pilotActivation), delete: admin,
  },
  hooks: { beforeValidate: [({ data, req }) => {
    if (req.user?.collection === 'users') data!.group = idOf((req.user as any).group)
    return data
  }] },
  fields: [
    groupField,
    { name: 'tokenHash', type: 'text', required: true, unique: true, access: { read: () => false } },
    { name: 'expiresAt', type: 'date', required: true },
    { name: 'witness', type: 'relationship', relationTo: 'users', required: true },
    { name: 'learner', type: 'relationship', relationTo: 'users', unique: true },
  ],
}
export const RequestLimits: CollectionConfig = {
  slug: 'request-limits', admin: { group: 'Pilot operations' },
  access: {
    create: ({ req }) => Boolean(req.context.requestLimit),
    read: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.requestLimit),
    update: () => false, delete: admin,
  },
  fields: [
    { name: 'key', type: 'text', unique: true, required: true, index: true },
    { name: 'bucket', type: 'text', required: true, index: true },
  ],
}
