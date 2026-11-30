import type { GlobalConfig } from 'payload'
export const PilotControls: GlobalConfig = {
  slug: 'pilot-controls',
  access: { read: ({ req }) => req.user?.collection === 'admins' || Boolean(req.context.providerControl), update: ({ req }) => req.user?.collection === 'admins' },
  fields: [
    { name: 'killSwitch', type: 'checkbox', defaultValue: false },
    ...['stt', 'tts', 'ocr', 'explain'].map(name => ({ name, type: 'checkbox' as const, defaultValue: true })),
    { name: 'dailyPhotoLimit', type: 'number', min: 0, max: 100, defaultValue: 10 },
    { name: 'dailySpeechMinutes', type: 'number', min: 0, max: 60, defaultValue: 10 },
    { name: 'dailyExplanationLimit', type: 'number', min: 0, max: 100, defaultValue: 5 },
    { name: 'globalDailyRequests', type: 'number', min: 0, max: 10000, defaultValue: 300 },
    { name: 'globalDailyBudgetPaise', type: 'number', min: 0, max: 1000000, defaultValue: 30000, admin: { description: 'Conservative request budget; each bounded request reserves maxRequestPaise. Reconcile provider invoices.' } },
    { name: 'maxRequestPaise', type: 'number', min: 1, max: 100000, defaultValue: 100, admin: { description: 'Set at or above the contracted worst-case cost for any bounded request. Never reduce without reviewing provider prices.' } },
  ],
}
