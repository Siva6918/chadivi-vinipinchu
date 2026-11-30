import { api, cloudAvailable } from './client'
import { language } from '../config/languages'
import { capabilities } from './capabilities'
export async function converse(text, id, hasPage) {
  if (!cloudAvailable() || !(await capabilities()).assistant) return { available: false }
  return api('assistant', { text: text.slice(0, 1200), locale: language(id).locale, hasPage }, { timeout: 6500 })
}
