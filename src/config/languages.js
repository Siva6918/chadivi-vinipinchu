import te from '../i18n/te.json'
import hi from '../i18n/hi.json'
import en from '../i18n/en.json'

// Add a language here, including its prompts, to extend the application.
export const languages = [
  { id: 'te', name: 'Telugu', native: 'తెలుగు', locale: 'te-IN', script: /[\u0C00-\u0C7F]/g, pack: 'tel', prompts: te, aliases: ['telugu', 'తెలుగు'] },
  { id: 'hi', name: 'Hindi', native: 'हिन्दी', locale: 'hi-IN', script: /[\u0900-\u097F]/g, pack: 'hin', prompts: hi, aliases: ['hindi', 'हिंदी', 'हिन्दी'] },
  { id: 'en', name: 'English', native: 'English', locale: 'en-IN', script: /[a-z]/gi, pack: 'eng', prompts: en, aliases: ['english', 'ఇంగ్లీష్', 'इंग्लिश'] },
]
export const language = id => languages.find(item => item.id === id) || languages[0]
export const prompt = (id, key, values = {}) => {
  let text = language(id).prompts[key] || en[key] || key
  Object.entries(values).forEach(([key, value]) => { text = text.replaceAll(`{${key}}`, String(value)) })
  return text
}
export function detectLanguage(text, preferred = 'hi') {
  const ranked = languages.map(item => ({ id: item.id, count: (text.match(item.script) || []).length }))
  ranked.sort((a, b) => b.count - a.count || (a.id === preferred ? -1 : 1))
  return ranked[0]?.count ? ranked[0].id : 'en'
}
