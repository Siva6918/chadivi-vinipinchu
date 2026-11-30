export const settings = {
  timeout: 8000, maxImageSide: 1280, jpegQuality: 0.72,
  consentVersion: '2026-01', mvpLanguages: ['te', 'hi', 'en'],
}
let mode = 'demo'
export const setProviderMode = value => { mode = value }
export const isPilot = () => mode === 'pilot'
