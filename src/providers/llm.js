import { api, cloudAvailable, fallback } from './client'
import { language, prompt } from '../config/languages'
export async function explainWithProvider(text, id) {
  if (!cloudAvailable()) return prompt(id, 'unknown')
  try {
    const result = await api('explain', { text: text.slice(0, 6000), locale: language(id).locale })
    return result.medical ? prompt(id, 'safe') : result.uncertain ? prompt(id, 'unknown') : result.explanation || prompt(id, 'unknown')
  } catch (error) { fallback('explain', error); return prompt(id, 'unknown') }
}
